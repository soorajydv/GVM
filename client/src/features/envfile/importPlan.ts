import type { Variable } from '../../types';
import { maskingProblem } from '../variables/variableForm';
import type { EnvEntry } from './envFormat';

export type Change =
  | { action: 'create'; key: string; value: string; masked: boolean }
  | { action: 'update'; key: string; value: string; variable: Variable }
  | { action: 'delete'; key: string; variable: Variable };

export interface ImportPlan {
  changes: Change[];
  /** Entries GitLab would reject; they are left out of `changes`. */
  problems: { key: string; message: string }[];
  /** Variables in this environment that the file does not mention. */
  missing: Variable[];
  unchangedCount: number;
}

interface PlanInput {
  /** Each key at most once; see checkEntries for how duplicates are settled. */
  entries: Pick<EnvEntry, 'key' | 'value'>[];
  variables: Variable[];
  scope: string;
  maskNew: boolean;
  deleteMissing: boolean;
}

/** Keys that exist in `scope` and in no other environment. */
export function keysOnlyInScope(variables: Variable[], scope: string): Set<string> {
  const elsewhere = new Set(variables.filter((v) => v.environmentScope !== scope).map((v) => v.key));
  return new Set(variables.filter((v) => v.environmentScope === scope && !elsewhere.has(v.key)).map((v) => v.key));
}

/** Compares a file with the variables of one environment. Other environments are never touched. */
export function buildImportPlan({ entries, variables, scope, maskNew, deleteMissing }: PlanInput): ImportPlan {
  const inScope = variables.filter((variable) => variable.environmentScope === scope);
  const existing = new Map(inScope.map((variable) => [variable.key, variable]));
  const inFile = new Set(entries.map((entry) => entry.key));
  // Downloads cannot include hidden values, so their absence does not mean "delete".
  const missing = inScope.filter((variable) => !variable.hidden && !inFile.has(variable.key));
  const plan: ImportPlan = { changes: [], problems: [], missing, unchangedCount: 0 };

  for (const { key, value } of entries) {
    const variable = existing.get(key);
    if (!variable) {
      plan.changes.push({ action: 'create', key, value, masked: maskNew && !maskingProblem(value, false) });
      continue;
    }
    if (variable.value === value) {
      plan.unchangedCount++;
      continue;
    }
    const problem = variable.masked ? maskingProblem(value, !variable.raw) : undefined;
    if (problem) plan.problems.push({ key, message: problem });
    else plan.changes.push({ action: 'update', key, value, variable });
  }

  if (deleteMissing) {
    plan.changes.push(...missing.map((variable) => ({ action: 'delete' as const, key: variable.key, variable })));
  }
  return plan;
}
