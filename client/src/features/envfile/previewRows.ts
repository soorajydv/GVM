import type { CheckedEntry } from './envChecks';
import type { EnvLineError } from './envFormat';
import type { Change, ImportPlan } from './importPlan';

export type RowStatus = Change['action'] | 'same' | 'ignored' | 'skipped' | 'error';

export interface PreviewRow {
  /** Missing for variables that are only in GitLab. */
  line?: number;
  key?: string;
  status: RowStatus;
  before?: string;
  after?: string;
  /** Why this row will not be applied. */
  problem?: string;
  notes: string[];
  canChoose: boolean;
}

const CHANGE_STATUSES: RowStatus[] = ['create', 'update', 'delete'];

export const isChange = (row: PreviewRow) => CHANGE_STATUSES.includes(row.status);
export const isIssue = (row: PreviewRow) => Boolean(row.problem) || row.notes.length > 0;

const beforeOf = (change?: Change) =>
  change && change.action !== 'create' ? (change.variable.value ?? '(hidden)') : undefined;

/** Combines the file, its errors and the plan into one list, in file order. */
export function buildPreviewRows(entries: CheckedEntry[], errors: EnvLineError[], plan: ImportPlan): PreviewRow[] {
  const changes = new Map(plan.changes.map((change) => [change.key, change]));
  const problems = new Map(plan.problems.map(({ key, message }) => [key, message]));

  const fromEntry = ({ line, key, value, isUsed, canChoose, notes }: CheckedEntry): PreviewRow => {
    const row = { line, key, after: value, notes, canChoose };
    if (!isUsed) return { ...row, status: 'ignored' };
    const problem = problems.get(key);
    if (problem) return { ...row, status: 'skipped', problem };
    const change = changes.get(key);
    return { ...row, status: change?.action ?? 'same', before: beforeOf(change) };
  };

  const fileRows = [
    ...entries.map(fromEntry),
    ...errors.map(
      ({ line, key, message }): PreviewRow => ({ line, key, status: 'error', problem: message, notes: [], canChoose: false }),
    ),
  ].sort((a, b) => (a.line ?? 0) - (b.line ?? 0));

  const deletedRows = plan.changes
    .filter((change) => change.action === 'delete')
    .map((change): PreviewRow => ({ key: change.key, status: 'delete', before: beforeOf(change), notes: [], canChoose: false }));

  return [...fileRows, ...deletedRows];
}
