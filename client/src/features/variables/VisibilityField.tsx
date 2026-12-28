import { useId } from 'react';
import { Choice } from '../../components/Choice';
import type { Variable } from '../../types';
import type { Visibility } from './variableForm';

const OPTIONS: { value: Visibility; label: string; hint: string }[] = [
  { value: 'visible', label: 'Visible', hint: 'Can appear in job logs.' },
  { value: 'masked', label: 'Masked', hint: 'Replaced with [MASKED] in job logs.' },
  { value: 'hidden', label: 'Masked and hidden', hint: 'Also never shown again after saving. Cannot be undone.' },
];

interface VisibilityFieldProps {
  value: Visibility;
  variable?: Variable;
  onChange: (value: Visibility) => void;
}

/** GitLab only lets a variable be hidden when it is created, and never unhidden. */
function availableOptions(variable?: Variable) {
  if (!variable) return OPTIONS;
  return OPTIONS.filter((option) => (option.value === 'hidden') === variable.hidden);
}

export function VisibilityField({ value, variable, onChange }: VisibilityFieldProps) {
  const name = useId();
  return (
    <fieldset>
      <legend>Visibility</legend>
      {availableOptions(variable).map((option) => (
        <Choice
          key={option.value}
          type="radio"
          name={name}
          label={option.label}
          hint={option.hint}
          checked={option.value === value}
          onChange={() => onChange(option.value)}
        />
      ))}
    </fieldset>
  );
}
