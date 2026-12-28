import { describe, expect, test } from 'vitest';
import type { Variable } from '../../types';
import { checkEntries, usedEntries } from './envChecks';
import { parseEnv, serializeEnv } from './envFormat';
import { buildImportPlan, keysOnlyInScope } from './importPlan';
import { buildPreviewRows } from './previewRows';

const variable = (key: string, value: string | null, extra: Partial<Variable> = {}): Variable => ({
  key,
  value,
  variableType: 'env_var',
  protected: false,
  masked: false,
  hidden: value === null,
  raw: false,
  environmentScope: '*',
  description: '',
  ...extra,
});

const parseValue = (text: string) => parseEnv(text).entries[0]?.value;

describe('parseEnv', () => {
  test.each([
    ['A=plain', 'plain'],
    ['export A = spaced  ', 'spaced'],
    ['A=', ''],
    ['A= # note', ''],
    ['A=value # note', 'value'],
    ['A=http://x.test/#part', 'http://x.test/#part'],
    ["A='it # stays $HOME \\n' # note", 'it # stays $HOME \\n'],
    ['A="one\\ntwo \\"quoted\\""', 'one\ntwo "quoted"'],
    ['A="one\r\ntwo"\r\n', 'one\ntwo'],
    ['\uFEFFA=bom', 'bom'],
  ])('%j', (text, expected) => {
    expect(parseValue(text)).toBe(expected);
    expect(parseEnv(text).errors).toEqual([]);
  });

  test('reports bad lines with their number, and keeps reading', () => {
    const { entries, errors } = parseEnv("A=1\nMY-KEY=2\nB='open\nA=3\nC=4");
    expect(errors.map(({ line, key }) => [line, key])).toEqual([[2, undefined], [3, 'B']]);
    expect(entries.map(({ line, key }) => [line, key])).toEqual([[1, 'A'], [4, 'A'], [5, 'C']]);
  });
});

test('a downloaded file reads back exactly, even with awkward values', () => {
  const values = ['', 'plain', ' padded ', '#hash', 'a b # c', "it's", `'"\`$X\\n`, 'x\ny\n', "a'\r\nb", 'C:\\new', '"', 'é✓'];
  const variables = values.map((value, index) => variable(`KEY_${index}`, value, { environmentScope: 'review/*' }));
  const text = serializeEnv([...variables, variable('OTHER', 'x'), variable('H', null, { environmentScope: 'review/*' })], 'project', {
    path: 'acme/web',
    scope: 'review/*',
  });
  const parsed = parseEnv(text);
  expect(parsed.errors).toEqual([]);
  expect(parsed.entries.map(({ key, value }) => ({ key, value }))).toEqual(variables.map(({ key, value }) => ({ key, value })));
  expect(parsed.source).toEqual({ path: 'acme/web', scope: 'review/*' });
});

describe('checkEntries', () => {
  const check = (text: string, options = {}) =>
    checkEntries(parseEnv(text).entries, { trim: true, chosenLines: new Map(), ...options });

  test('uses the last duplicate unless another line is chosen', () => {
    const text = 'A=1\nB=x\nA=2';
    expect(usedEntries(check(text)).map(({ value }) => value)).toEqual(['x', '2']);
    expect(usedEntries(check(text, { chosenLines: new Map([['A', 1]]) })).map(({ value }) => value)).toEqual(['1', 'x']);
    expect(check(text).map(({ notes }) => notes.length)).toEqual([1, 0, 1]);
    expect(check('A=1\nA=1')[0]).toMatchObject({ isUsed: false, canChoose: false });
  });

  test('trims spaces but keeps line breaks, and can be turned off', () => {
    expect(check("A='  x '")[0]).toMatchObject({ value: 'x', notes: ['Extra spaces removed.'] });
    expect(check("A='  x '", { trim: false })[0]).toMatchObject({ value: '  x ' });
    expect(check('A=  x  ')[0]).toMatchObject({ value: 'x', notes: ['Extra spaces removed.'] });
    expect(check("A='key\n'")[0]).toMatchObject({ value: 'key\n', notes: [] });
  });

  test('points out values that are probably mistakes', () => {
    expect(check('A=')[0]?.notes[0]).toMatch(/empty/);
    expect(check('A=abc"')[0]?.notes[0]).toMatch(/quote/);
    expect(check('A=http://${HOST}/')[0]?.notes[0]).toMatch(/another variable/);
    expect(check('Key=1\nKEY=2')[1]?.notes[0]).toMatch(/line 1/);
  });
});

test('buildPreviewRows gives every line of the file one status', () => {
  const { entries, errors } = parseEnv('SAME=1\nBAD-KEY=1\nA=1\nA=2\nMASKED=short');
  const checked = checkEntries(entries, { trim: true, chosenLines: new Map() });
  const variables = [variable('SAME', '1'), variable('GONE', 'x'), variable('MASKED', 'long-enough', { masked: true })];
  const input = { variables, scope: '*', maskNew: false, deleteMissing: true };
  const rows = buildPreviewRows(checked, errors, buildImportPlan({ ...input, entries: usedEntries(checked) }));
  expect(rows.map(({ line, status }) => [line, status])).toEqual([
    [1, 'same'], [2, 'error'], [3, 'ignored'], [4, 'create'], [5, 'skipped'], [undefined, 'delete'],
  ]);
});

describe('buildImportPlan', () => {
  const variables = [
    variable('SAME', '1'),
    variable('CHANGED', 'old'),
    variable('CHANGED', 'prod', { environmentScope: 'production' }),
    variable('MASKED', 'long-enough', { masked: true }),
    variable('HIDDEN', null, { masked: true }),
    variable('GONE', 'x'),
  ];
  const { entries } = parseEnv('SAME=1\nCHANGED=new\nMASKED=short\nNEW=brand-new-value\nTINY=1');
  const base = { entries, variables, scope: '*', maskNew: false, deleteMissing: false };

  test('finds what changed in the chosen environment only', () => {
    const plan = buildImportPlan(base);
    expect(plan.changes.map(({ action, key }) => `${action} ${key}`)).toEqual([
      'update CHANGED',
      'create NEW',
      'create TINY',
    ]);
    expect(plan.changes[0]).toMatchObject({ variable: { environmentScope: '*' } });
    expect(plan.problems.map(({ key }) => key)).toEqual(['MASKED']);
    expect(plan.unchangedCount).toBe(1);
  });

  test('deletes missing variables only when asked, and never hidden ones', () => {
    expect(buildImportPlan(base).missing.map(({ key }) => key)).toEqual(['GONE']);
    const deleted = buildImportPlan({ ...base, deleteMissing: true }).changes.filter((c) => c.action === 'delete');
    expect(deleted.map(({ key }) => key)).toEqual(['GONE']);
  });

  test('masks new variables where GitLab allows it', () => {
    const created = buildImportPlan({ ...base, maskNew: true }).changes.filter((c) => c.action === 'create');
    expect(created.map(({ key, masked }) => [key, masked])).toEqual([['NEW', true], ['TINY', false]]);
  });
});

test('keysOnlyInScope leaves out keys that also exist in another environment', () => {
  const production = { environmentScope: 'production' };
  const variables = [variable('ONLY', '1'), variable('BOTH', '1'), variable('BOTH', '2', production), variable('OTHER', '1', production)];
  expect([...keysOnlyInScope(variables, '*')]).toEqual(['ONLY']);
});
