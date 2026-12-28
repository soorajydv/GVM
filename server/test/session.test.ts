import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { startTestApp } from './helpers.js';
import { MOCK_TOKEN } from './mock/data.js';

let app: Awaited<ReturnType<typeof startTestApp>>;
beforeEach(async () => void (app = await startTestApp()));
afterEach(() => app.close());

test('connects, reports the session, and disconnects', async () => {
  expect((await app.api('GET', '/session')).body.connection).toBeNull();

  const connected = await app.connect();
  expect(connected.status).toBe(201);
  expect(connected.body.connection).toEqual({
    gitlabUrl: app.gitlabUrl,
    user: { id: 7, name: 'Demo User', username: 'demo' },
  });

  expect((await app.api('GET', '/session')).body.connection.user.username).toBe('demo');
  expect((await app.api('DELETE', '/session')).status).toBe(204);
  expect((await app.api('GET', '/groups')).status).toBe(401);
});

test('keeps the token out of responses and the cookie away from scripts', async () => {
  const connected = await app.connect();
  expect(JSON.stringify(connected.body)).not.toContain(MOCK_TOKEN);
  expect(connected.headers.get('set-cookie')).toMatch(/HttpOnly.*SameSite=Strict/i);
  expect(connected.headers.get('cache-control')).toBe('no-store');
});

test('rejects a bad token, a bad URL and malformed JSON', async () => {
  expect((await app.connect('wrong')).status).toBe(401);
  expect((await app.api('POST', '/session', { gitlabUrl: 'ftp://x.test', token: 'x' })).status).toBe(400);
  expect((await app.api('POST', '/session', 'text')).status).toBe(400);
});

test('does not forward the token when the instance redirects', async () => {
  const paths: string[] = [];
  const redirector = createServer((req, res) => {
    paths.push(req.url ?? '');
    res.writeHead(302, { Location: '/elsewhere' }).end();
  }).listen(0, '127.0.0.1');
  await new Promise((resolve) => redirector.once('listening', resolve));
  const { port } = redirector.address() as AddressInfo;

  const result = await app.api('POST', '/session', { gitlabUrl: `http://127.0.0.1:${port}`, token: 'secret' });
  redirector.close();

  expect(result.status).toBe(502);
  expect(paths).toEqual(['/api/v4/user']);
});
