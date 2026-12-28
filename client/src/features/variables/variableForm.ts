import type { SaveVariableInput } from '../../hooks/useVariables';
import type { Variable, VariableType } from '../../types';

export type Visibility = 'visible' | 'masked' | 'hidden';

export interface VariableFormValues {
  key: string;
  value: string;
  variableType: VariableType;
  environmentScope: string;
  description: string;
  visibility: Visibility;
  protected: boolean;
  expand: boolean;
}

export type VariableFormErrors = Partial<Record<'key' | 'value', string>>;

// Same rules as GitLab's Ci::Maskable.
const MASKABLE_RAW = /^\S{8,}$/;
const MASKABLE_EXPANDED = /^[a-zA-Z0-9_+=/@:.~-]{8,}$/;

const visibilityOf = (variable: Variable): Visibility => {
  if (variable.hidden) return 'hidden';
  return variable.masked ? 'masked' : 'visible';
};

export const toFormValues = (variable?: Variable): VariableFormValues => ({
  key: variable?.key ?? '',
  value: variable?.value ?? '',
  variableType: variable?.variableType ?? 'env_var',
  environmentScope: variable?.environmentScope ?? '*',
  description: variable?.description ?? '',
  visibility: variable ? visibilityOf(variable) : 'visible',
  protected: variable?.protected ?? false,
  expand: !variable?.raw,
});

/** GitLab never returns a hidden value, so an empty field means "keep it". */
const keepsStoredValue = (values: VariableFormValues, variable?: Variable) =>
  Boolean(variable?.hidden) && values.value === '';

/** Why GitLab would refuse to mask a value, or undefined when it can be masked. */
export function maskingProblem(value: string, expand: boolean): string | undefined {
  if (!MASKABLE_RAW.test(value)) return 'A masked value needs at least 8 characters and no spaces or line breaks.';
  if (expand && !MASKABLE_EXPANDED.test(value)) {
    return 'To mask a value with special characters, turn off “Expand variable references”.';
  }
  return undefined;
}

export function validate(values: VariableFormValues, variable?: Variable): VariableFormErrors {
  const errors: VariableFormErrors = {};
  if (!/^[A-Za-z0-9_]{1,255}$/.test(values.key)) {
    errors.key = 'Use 1 to 255 letters, digits or underscores.';
  }
  if (values.visibility !== 'visible' && !keepsStoredValue(values, variable)) {
    const problem = maskingProblem(values.value, values.expand);
    if (problem) errors.value = problem;
  }
  return errors;
}

export function toSaveInput(values: VariableFormValues, variable?: Variable): SaveVariableInput {
  const attributes = {
    variableType: values.variableType,
    protected: values.protected,
    masked: values.visibility !== 'visible',
    raw: !values.expand,
    environmentScope: values.environmentScope.trim() || '*',
    description: values.description.trim(),
  };

  if (!variable) {
    const { key, value } = values;
    return { mode: 'create', input: { ...attributes, key, value, hidden: values.visibility === 'hidden' } };
  }
  const value = keepsStoredValue(values, variable) ? undefined : values.value;
  return { mode: 'update', variable, input: { ...attributes, value } };
}
