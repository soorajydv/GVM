import { expect, test, vi } from 'vitest';
import type { GitlabClient } from '../src/gitlab/client.js';
import { deleteVariable } from '../src/gitlab/variables.js';

test('refuses to delete when GitLab resolves the key to another scope', async () => {
  const request = vi.fn().mockResolvedValue({ key: 'TOKEN', value: 'x', environment_scope: 'production' });
  const client = { request } as unknown as GitlabClient;

  await expect(
    deleteVariable(client, { owner: 'groups', ownerId: 1, key: 'TOKEN', scope: 'staging' }),
  ).rejects.toMatchObject({ status: 409 });
  expect(request).toHaveBeenCalledTimes(1);
});
