import type { CreateVariableInput, NamespaceKind, UpdateVariableInput, Variable } from '../types';
import { http } from './http';

export interface VariableOwner {
  kind: NamespaceKind;
  id: number;
}

type VariableRef = Pick<Variable, 'key' | 'environmentScope'>;

const collectionPath = ({ kind, id }: VariableOwner) => `/${kind}s/${id}/variables`;
const itemPath = (owner: VariableOwner, { key, environmentScope }: VariableRef) =>
  `${collectionPath(owner)}/${encodeURIComponent(key)}?${new URLSearchParams({ scope: environmentScope })}`;

export const listVariables = (owner: VariableOwner) => http<Variable[]>('GET', collectionPath(owner));

export const createVariable = (owner: VariableOwner, input: CreateVariableInput) =>
  http<Variable>('POST', collectionPath(owner), input);

export const updateVariable = (owner: VariableOwner, ref: VariableRef, input: UpdateVariableInput) =>
  http<Variable>('PUT', itemPath(owner, ref), input);

export const deleteVariable = (owner: VariableOwner, ref: VariableRef) => http<void>('DELETE', itemPath(owner, ref));
