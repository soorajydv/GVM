import { afterAll, beforeAll, expect, test } from 'vitest';
import { startTestApp } from './helpers.js';

let app: Awaited<ReturnType<typeof startTestApp>>;
beforeAll(async () => {
  app = await startTestApp();
  await app.connect();
});
afterAll(() => app.close());

const names = async (path: string) => (await app.api('GET', path)).body.items.map((item: { name: string }) => item.name);

test('browses the group tree', async () => {
  expect(await names('/groups')).toEqual(['Acme', 'Labs']);
  expect(await names('/groups/1/subgroups')).toEqual(['Platform', 'Payments']);
  expect(await names('/groups/1/projects')).toEqual(['storefront']);
});

test('searches groups at any depth, and projects', async () => {
  expect(await names('/groups?search=pay')).toEqual(['Payments']);
  expect(await names('/projects?search=gateway')).toEqual(['api-gateway']);
});

test('rejects ids that are not numbers', async () => {
  expect((await app.api('GET', '/groups/abc')).status).toBe(400);
  expect((await app.api('GET', '/projects/999')).status).toBe(404);
});
