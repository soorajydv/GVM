import type { CreateVariableInput, NamespaceKind, UpdateVariableInput, Variable } from '../types';
import { http } from './http';

export interface VariableOwner {
  kind: NamespaceKind;
  id: number;
}

interface VariableRef extends Pick<Variable, 'key' | 'environmentScope'> {
  /** Set when a fresh list shows the key in no other scope. Saves the server a request to check that. */
  onlyScope?: boolean;
}

const collectionPath = ({ kind, id }: VariableOwner) => `/${kind}s/${id}/variables`;
const itemPath = (owner: VariableOwner, { key, environmentScope, onlyScope }: VariableRef) =>
  `${collectionPath(owner)}/${encodeURIComponent(key)}?${new URLSearchParams({ scope: environmentScope, ...(onlyScope && { onlyScope: 'true' }) })}`;

export const listVariables = (owner: VariableOwner) => http<Variable[]>('GET', collectionPath(owner));

export const createVariable = (owner: VariableOwner, input: CreateVariableInput) =>
  http<Variable>('POST', collectionPath(owner), input);

export const updateVariable = (owner: VariableOwner, ref: VariableRef, input: UpdateVariableInput) =>
  http<Variable>('PUT', itemPath(owner, ref), input);

export const deleteVariable = (owner: VariableOwner, ref: VariableRef) => http<void>('DELETE', itemPath(owner, ref));
