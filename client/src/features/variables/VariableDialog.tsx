import { useId, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import type { VariableOwner } from '../../api/variables';
import { Button } from '../../components/Button';
import { Choice } from '../../components/Choice';
import { Field } from '../../components/Field';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toaster';
import { useSaveVariable } from '../../hooks/useVariables';
import type { Variable, VariableType } from '../../types';
import { toFormValues, toSaveInput, validate, type VariableFormValues } from './variableForm';
import { VisibilityField } from './VisibilityField';

interface VariableDialogProps {
  owner: VariableOwner;
  /** The variable to edit; leave out to create one. */
  variable?: Variable;
  knownScopes: string[];
  onClose: () => void;
}

export function VariableDialog({ owner, variable, knownScopes, onClose }: VariableDialogProps) {
  const [values, setValues] = useState(() => toFormValues(variable));
  const [showErrors, setShowErrors] = useState(false);
  const save = useSaveVariable(owner);
  const toast = useToast();
  const scopeListId = useId();

  const errors = showErrors ? validate(values, variable) : {};
  const set = (changes: Partial<VariableFormValues>) => setValues((current) => ({ ...current, ...changes }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (Object.keys(validate(values, variable)).length > 0) {
      // Render the errors first, so the field to fix can be found and focused.
      flushSync(() => setShowErrors(true));
      event.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }

    const request = toSaveInput(values, variable);
    save.mutate(request, {
      onSuccess: (saved) => {
        // GitLab silently ignores group scopes on plans that do not include them.
        if (saved.environmentScope !== request.input.environmentScope) {
          toast(`${saved.key} was saved, but GitLab set its scope to “${saved.environmentScope}”.`, 'warning');
        } else {
          toast(variable ? `${saved.key} updated` : `${saved.key} added`);
        }
        onClose();
      },
    });
  };

  return (
    <Modal title={variable ? 'Edit variable' : 'Add variable'} busy={save.isPending} onClose={onClose}>
      <form className="variable-form" onSubmit={submit} noValidate>
        <div className="modal__body">
          <Field
            label="Key"
            error={errors.key}
            hint={variable && 'GitLab does not allow renaming. Add a new variable instead.'}
          >
            {(control) => (
              <input
                {...control}
                className="mono"
                value={values.key}
                readOnly={Boolean(variable)}
                autoFocus={!variable}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => set({ key: event.target.value })}
              />
            )}
          </Field>

          <Field
            label="Value"
            error={errors.value}
            hint={variable?.hidden && 'The current value is hidden. Leave this empty to keep it.'}
          >
            {(control) => (
              <textarea
                {...control}
                className="mono"
                rows={values.variableType === 'file' ? 8 : 3}
                value={values.value}
                autoFocus={Boolean(variable)}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => set({ value: event.target.value })}
              />
            )}
          </Field>

          <div className="variable-form__pair">
            <Field label="Type">
              {(control) => (
                <select
                  {...control}
                  value={values.variableType}
                  onChange={(event) => set({ variableType: event.target.value as VariableType })}
                >
                  <option value="env_var">Variable</option>
                  <option value="file">File</option>
                </select>
              )}
            </Field>
            <Field label="Environment scope" hint="* applies to all environments.">
              {(control) => (
                <>
                  <input
                    {...control}
                    className="mono"
                    list={scopeListId}
                    maxLength={255}
                    value={values.environmentScope}
                    onChange={(event) => set({ environmentScope: event.target.value })}
                  />
                  <datalist id={scopeListId}>
                    {knownScopes.map((scope) => (
                      <option key={scope} value={scope} />
                    ))}
                  </datalist>
                </>
              )}
            </Field>
          </div>

          <Field label="Description (optional)">
            {(control) => (
              <input
                {...control}
                maxLength={255}
                value={values.description}
                onChange={(event) => set({ description: event.target.value })}
              />
            )}
          </Field>

          <VisibilityField
            value={values.visibility}
            variable={variable}
            onChange={(visibility) => set({ visibility })}
          />

          <fieldset>
            <legend>Options</legend>
            <Choice
              type="checkbox"
              label="Protected"
              hint="Only available to pipelines on protected branches and tags."
              checked={values.protected}
              onChange={(event) => set({ protected: event.target.checked })}
            />
            <Choice
              type="checkbox"
              label="Expand variable references"
              hint="Treat $NAME in the value as a reference to another variable."
              checked={values.expand}
              onChange={(event) => set({ expand: event.target.checked })}
            />
          </fieldset>
        </div>

        <footer className="modal__footer">
          {save.error && (
            <p className="form-error" role="alert">
              {save.error.message}
            </p>
          )}
          <Button onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" busy={save.isPending}>
            {variable ? 'Save changes' : 'Add variable'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
