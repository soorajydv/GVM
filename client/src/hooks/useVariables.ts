import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createVariable,
  deleteVariable,
  listVariables,
  updateVariable,
  type VariableOwner,
} from '../api/variables';
import type { CreateVariableInput, UpdateVariableInput, Variable } from '../types';

export const variablesKey = ({ kind, id }: VariableOwner) => ['variables', kind, id] as const;

export const useVariables = (owner: VariableOwner) =>
  useQuery({ queryKey: variablesKey(owner), queryFn: () => listVariables(owner) });

/** Runs a change, then waits for the list to reload so the UI never shows stale rows. */
function useVariableMutation<TInput, TResult>(
  owner: VariableOwner,
  mutationFn: (input: TInput) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: variablesKey(owner) }),
  });
}

export type SaveVariableInput =
  | { mode: 'create'; input: CreateVariableInput }
  | { mode: 'update'; variable: Variable; input: UpdateVariableInput };

export const useSaveVariable = (owner: VariableOwner) =>
  useVariableMutation(owner, (save: SaveVariableInput) =>
    save.mode === 'create' ? createVariable(owner, save.input) : updateVariable(owner, save.variable, save.input),
  );

export const useDeleteVariable = (owner: VariableOwner) =>
  useVariableMutation(owner, (variable: Variable) => deleteVariable(owner, variable));
