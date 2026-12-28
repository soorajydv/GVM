import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createVariable, deleteVariable, listVariables, updateVariable, type VariableOwner } from '../api/variables';
import { keysOnlyInScope, type Change } from '../features/envfile/importPlan';
import { variablesKey } from './useVariables';

const PARALLEL_REQUESTS = 4;

export interface ImportResult {
  applied: Set<string>;
  failures: Map<string, string>;
}

/**
 * One fresh list replaces a check per variable. Keys it does not vouch for are still checked one by one.
 * New variables need no check, so an import that only adds skips the list.
 */
async function loadKeysOnlyInScope(owner: VariableOwner, scope: string, changes: Change[]): Promise<Set<string>> {
  if (changes.every((change) => change.action === 'create')) return new Set();
  return keysOnlyInScope(await listVariables(owner), scope);
}

async function applyChange(owner: VariableOwner, scope: string, change: Change, onlyScope: boolean): Promise<void> {
  if (change.action === 'delete') return deleteVariable(owner, { ...change.variable, onlyScope });
  // Only the value is sent, so every other setting stays as it is in GitLab.
  if (change.action === 'update') {
    await updateVariable(owner, { ...change.variable, onlyScope }, { value: change.value });
    return;
  }

  const created = await createVariable(owner, {
    key: change.key,
    value: change.value,
    variableType: 'env_var',
    protected: false,
    masked: change.masked,
    hidden: false,
    raw: true,
    environmentScope: scope,
    description: '',
  });
  if (created.environmentScope !== scope) {
    throw new Error(`Added, but GitLab set its environment to “${created.environmentScope}”.`);
  }
}

/** Applies changes a few at a time. One failure does not stop the others. */
export function useImportVariables(owner: VariableOwner) {
  const queryClient = useQueryClient();
  const [finishedCount, setFinishedCount] = useState(0);

  const mutation = useMutation({
    mutationFn: async ({ changes, scope }: { changes: Change[]; scope: string }): Promise<ImportResult> => {
      const result: ImportResult = { applied: new Set(), failures: new Map() };
      const queue = [...changes];
      setFinishedCount(0);
      const safeKeys = await loadKeysOnlyInScope(owner, scope, changes);

      const work = async () => {
        for (let change = queue.shift(); change; change = queue.shift()) {
          try {
            await applyChange(owner, scope, change, safeKeys.has(change.key));
            result.applied.add(change.key);
          } catch (error) {
            result.failures.set(change.key, error instanceof Error ? error.message : 'Unknown error');
          }
          setFinishedCount((count) => count + 1);
        }
      };
      await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, work));
      return result;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: variablesKey(owner) }),
  });

  return { ...mutation, finishedCount };
}
