import type { ComponentProps, ReactNode } from 'react';

interface ChoiceProps extends ComponentProps<'input'> {
  type: 'radio' | 'checkbox';
  label: string;
  hint: ReactNode;
}

/** A radio button or checkbox with an explanation underneath its label. */
export function Choice({ label, hint, ...input }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...input} />
      <span>
        <span className="choice__label">{label}</span>
        <span className="choice__hint">{hint}</span>
      </span>
    </label>
  );
}
