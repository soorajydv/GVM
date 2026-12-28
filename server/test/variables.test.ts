import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Variable } from '../src/gitlab/variables.js';
import { startTestApp } from './helpers.js';
import { FORBIDDEN_GROUP_ID } from './mock/gitlab.js';

let app: Awaited<ReturnType<typeof startTestApp>>;
beforeEach(async () => {
  app = await startTestApp();
  await app.connect();
});
afterEach(() => app.close());

const attributes = {
  variableType: 'env_var',
  protected: false,
  masked: false,
  raw: false,
  environmentScope: '*',
  description: '',
};
const newVariable = { ...attributes, key: 'NEW_KEY', value: 'hello', hidden: false };

const list = async (path: string): Promise<Variable[]> => (await app.api('GET', path)).body;

describe.each(['/groups/2/variables', '/projects/102/variables'])('%s', (path) => {
  test('creates, updates and deletes a variable', async () => {
    expect((await app.api('POST', path, newVariable)).status).toBe(201);
    expect(await list(path)).toEqual([newVariable]);

    const updated = await app.api('PUT', `${path}/NEW_KEY?scope=*`, { ...attributes, value: 'bye', protected: true });
    expect(updated.body).toMatchObject({ key: 'NEW_KEY', value: 'bye', protected: true });

    expect((await app.api('DELETE', `${path}/NEW_KEY?scope=*`)).status).toBe(204);
    expect(await list(path)).toEqual([]);
  });
});

test('reads every page of variables', async () => {
  const path = '/projects/102/variables';
  await Promise.all(
    Array.from({ length: 120 }, (_, i) => app.api('POST', path, { ...newVariable, key: `KEY_${i}` })),
  );
  expect(await list(path)).toHaveLength(120);
});

test('only touches the variable in the requested scope', async () => {
  const path = '/projects/101/variables';
  await app.api('DELETE', `${path}/API_BASE_URL?scope=staging`);
  const scopes = (await list(path)).filter((v) => v.key === 'API_BASE_URL').map((v) => v.environmentScope);
  expect(scopes).toEqual(['production']);
  expect((await app.api('DELETE', `${path}/API_BASE_URL?scope=staging`)).status).toBe(404);
  expect((await app.api('DELETE', `${path}/API_BASE_URL`)).status).toBe(400);
});

test('changes only the value when nothing else is sent', async () => {
  const path = '/projects/101/variables';
  const before = (await list(path)).find((v) => v.key === 'DATABASE_PASSWORD');
  const updated = await app.api('PUT', `${path}/DATABASE_PASSWORD?scope=*`, { value: 'new-password' });
  expect(updated.body).toEqual({ ...before, value: 'new-password' });
});

test('never exposes hidden values, and edits them without a new value', async () => {
  const path = '/projects/101/variables';
  const created = await app.api('POST', path, { ...newVariable, value: 'long-secret', hidden: true });
  expect(created.body).toMatchObject({ value: null, hidden: true, masked: true });

  const updated = await app.api('PUT', `${path}/NEW_KEY?scope=*`, { ...attributes, masked: true, description: 'note' });
  expect(updated.body).toMatchObject({ value: null, description: 'note' });
});

test('explains validation and permission errors', async () => {
  const path = '/projects/101/variables';
  expect((await app.api('POST', path, { ...newVariable, key: 'BAD-KEY' })).body.message).toMatch(/letters, digits/);
  expect((await app.api('POST', path, { ...newVariable, key: 'NODE_ENV' })).body.message).toMatch(/already been taken/);
  expect((await app.api('POST', path, { ...newVariable, masked: true })).body.message).toBe('GitLab: value is invalid');
  expect((await app.api('GET', `/groups/${FORBIDDEN_GROUP_ID}/variables`)).status).toBe(403);
});
