import express from 'express';
import { afterEach, expect, test } from 'vitest';
import { GitlabClient } from '../src/gitlab/client.js';
import { listen } from './helpers.js';

let close: (() => void) | undefined;
afterEach(() => close?.());

/** Rejects the first `rejections` requests with a 429, and records when each request arrived. */
async function startLimited(rejections: number, retryAfter: string) {
  const arrivals: number[] = [];
  const app = express();
  app.use((_req, res) => {
    arrivals.push(Date.now());
    if (arrivals.length <= rejections) res.status(429).set('Retry-After', retryAfter).send('Retry later');
    else res.json({ ok: true });
  });
  const server = await listen(app);
  close = server.close;
  return { client: new GitlabClient(server.url, 'token'), arrivals };
}

test('waits as long as GitLab asks, then retries', async () => {
  const { client, arrivals } = await startLimited(1, '1');
  expect(await client.request('/x', { method: 'POST', body: {} })).toEqual({ ok: true });
  expect(arrivals).toHaveLength(2);
  expect(arrivals[1]! - arrivals[0]!).toBeGreaterThanOrEqual(950);
});

test('holds back other requests while rate limited', async () => {
  const { client, arrivals } = await startLimited(1, '1');
  const first = client.request('/x');
  await expect.poll(() => arrivals.length).toBe(1);
  await new Promise((resolve) => setTimeout(resolve, 100));
  await Promise.all([first, client.request('/y')]);
  expect(arrivals).toHaveLength(3);
  expect(arrivals[1]! - arrivals[0]!).toBeGreaterThanOrEqual(950);
});

test('gives up at once when the wait would be too long', async () => {
  const { client, arrivals } = await startLimited(1, '3600');
  await expect(client.request('/x')).rejects.toMatchObject({ status: 429 });
  expect(arrivals).toHaveLength(1);
});
