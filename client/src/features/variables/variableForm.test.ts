import { describe, expect, test } from 'vitest';
import type { Variable } from '../../types';
import { toFormValues, toSaveInput, validate } from './variableForm';

const hiddenVariable: Variable = {
  key: 'SECRET',
  value: null,
  variableType: 'env_var',
  protected: true,
  masked: true,
  hidden: true,
  raw: true,
  environmentScope: 'production',
  description: '',
};

describe('validate', () => {
  const values = { ...toFormValues(), key: 'KEY' };

  test('checks the key', () => {
    expect(validate(values)).toEqual({});
    expect(validate({ ...values, key: '' }).key).toBeDefined();
    expect(validate({ ...values, key: 'MY-KEY' }).key).toBeDefined();
  });

  test('applies masking rules only to masked values', () => {
    expect(validate({ ...values, value: 'short' })).toEqual({});
    expect(validate({ ...values, value: 'short', visibility: 'masked' }).value).toMatch(/8 characters/);
    expect(validate({ ...values, value: 'has a space', visibility: 'hidden' }).value).toMatch(/spaces/);
  });

  test('allows special characters in masked values only without expansion', () => {
    const masked = { ...values, value: 'p$ss!word#1', visibility: 'masked' as const };
    expect(validate(masked).value).toMatch(/Expand/);
    expect(validate({ ...masked, expand: false })).toEqual({});
  });

  test('lets a hidden variable keep its stored value', () => {
    expect(validate(toFormValues(hiddenVariable), hiddenVariable)).toEqual({});
  });
});

describe('toSaveInput', () => {
  test('omits the value when a hidden variable keeps it', () => {
    const save = toSaveInput(toFormValues(hiddenVariable), hiddenVariable);
    expect(save.mode).toBe('update');
    expect(save.input).toMatchObject({ value: undefined, masked: true, raw: true, environmentScope: 'production' });
  });

  test('sends an empty value for a visible variable, and defaults the scope', () => {
    const visible = { ...hiddenVariable, hidden: false, masked: false, value: 'old' };
    const save = toSaveInput({ ...toFormValues(visible), value: '', environmentScope: ' ' }, visible);
    expect(save.input).toMatchObject({ value: '', environmentScope: '*' });
  });
});
