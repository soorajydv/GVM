import type { CreateVariableInput, UpdateVariableInput } from '../schemas/variable.schema.js';
import type { GitlabClient } from './client.js';
import { HttpError } from './errors.js';
import type { GitlabVariable, VariableType } from './types.js';

export type VariableOwner = 'groups' | 'projects';

/** GitLab identifies a variable by its key *and* environment scope. */
export interface VariableRef {
  owner: VariableOwner;
  ownerId: number;
  key: string;
  scope: string;
  /** The caller just saw this key in no other scope, so there is no other variable GitLab could resolve it to. */
  onlyScope?: boolean;
}

export interface Variable {
  key: string;
  /** Null when the variable is hidden: GitLab never returns the value. */
  value: string | null;
  variableType: VariableType;
  protected: boolean;
  masked: boolean;
  hidden: boolean;
  raw: boolean;
  environmentScope: string;
  description: string;
}

const scopeFilter = (scope: string) => ({ 'filter[environment_scope]': scope });
const collectionPath = (owner: VariableOwner, ownerId: number) => `/${owner}/${ownerId}/variables`;
const itemPath = (ref: VariableRef) => `${collectionPath(ref.owner, ref.ownerId)}/${encodeURIComponent(ref.key)}`;

const fromGitlab = (variable: GitlabVariable): Variable => ({
  key: variable.key,
  value: variable.value,
  variableType: variable.variable_type,
  protected: variable.protected,
  masked: variable.masked,
  hidden: variable.hidden ?? false,
  raw: variable.raw ?? false,
  environmentScope: variable.environment_scope ?? '*',
  description: variable.description ?? '',
});

const toGitlab = (input: UpdateVariableInput) => ({
  value: input.value,
  variable_type: input.variableType,
  protected: input.protected,
  masked: input.masked,
  raw: input.raw,
  environment_scope: input.environmentScope,
  description: input.description,
});

/**
 * GitLab may resolve a key to a variable in another scope (older versions ignore
 * the scope filter on groups). Refuse to touch anything but the exact match.
 */
async function assertExactMatch(client: GitlabClient, ref: VariableRef): Promise<void> {
  if (ref.onlyScope) return;
  const found = fromGitlab(await client.request<GitlabVariable>(itemPath(ref), { query: scopeFilter(ref.scope) }));
  if (found.environmentScope !== ref.scope) {
    throw new HttpError(409, `${ref.key} no longer exists in scope "${ref.scope}". Refresh and try again.`);
  }
}

export async function listVariables(client: GitlabClient, owner: VariableOwner, ownerId: number): Promise<Variable[]> {
  const variables = await client.all<GitlabVariable>(collectionPath(owner, ownerId));
  return variables
    .map(fromGitlab)
    .sort((a, b) => a.key.localeCompare(b.key) || a.environmentScope.localeCompare(b.environmentScope));
}

export async function createVariable(
  client: GitlabClient,
  owner: VariableOwner,
  ownerId: number,
  { key, hidden, ...input }: CreateVariableInput,
): Promise<Variable> {
  const created = await client.request<GitlabVariable>(collectionPath(owner, ownerId), {
    method: 'POST',
    body: { key, ...toGitlab(input), ...(hidden && { masked_and_hidden: true }) },
  });
  return fromGitlab(created);
}

export async function updateVariable(
  client: GitlabClient,
  ref: VariableRef,
  input: UpdateVariableInput,
): Promise<Variable> {
  await assertExactMatch(client, ref);
  const updated = await client.request<GitlabVariable>(itemPath(ref), {
    method: 'PUT',
    query: scopeFilter(ref.scope),
    body: toGitlab(input),
  });
  return fromGitlab(updated);
}

export async function deleteVariable(client: GitlabClient, ref: VariableRef): Promise<void> {
  await assertExactMatch(client, ref);
  await client.request(itemPath(ref), { method: 'DELETE', query: scopeFilter(ref.scope) });
}
