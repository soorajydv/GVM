import { useId, useState, type FormEvent } from 'react';
import type { VariableOwner } from '../../api/variables';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toaster';
import { useSaveVariable } from '../../hooks/useVariables';
import type { Variable } from '../../types';

interface MoveCopyVariablesDialogProps {
  owner: VariableOwner;
  variables: Variable[];
  knownScopes: string[];
  onClose: () => void;
  onComplete: () => void;
}

export function MoveCopyVariablesDialog({ owner, variables, knownScopes, onClose, onComplete }: MoveCopyVariablesDialogProps) {
  const [scope, setScope] = useState('');
  const [mode, setMode] = useState<'move' | 'copy'>('move');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState(variables);
  const save = useSaveVariable(owner);
  const toast = useToast();
  const scopeListId = useId();
  const hiddenCount = remaining.filter((variable) => variable.hidden || variable.value === null).length;
  const sameScopeCount = remaining.filter((variable) => variable.environmentScope === scope.trim()).length;
  const affectedCount = mode === 'move' ? remaining.length - sameScopeCount : remaining.length;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = scope.trim();
    if (!target) { setError('Enter an environment scope.'); return; }
    if (mode === 'copy' && hiddenCount) { setError('Hidden variables do not expose their values, so they cannot be copied.'); return; }
    if (affectedCount === 0) { setError('The selected variables already use this environment scope.'); return; }

    setBusy(true);
    setError('');
    const jobs = remaining
      .filter((variable) => mode === 'copy' || variable.environmentScope !== target)
      .map((variable) => ({ variable, promise: mode === 'move'
        ? save.mutateAsync({ mode: 'update', variable, input: { environmentScope: target } })
        : save.mutateAsync({
            mode: 'create',
            input: {
              key: variable.key,
              value: variable.value!,
              variableType: variable.variableType,
              protected: variable.protected,
              masked: variable.masked,
              hidden: variable.hidden,
              raw: variable.raw,
              environmentScope: target,
              description: variable.description,
            },
          }) }));
    const results = await Promise.allSettled(jobs.map((job) => job.promise));
    const failed = results.filter((result) => result.status === 'rejected').length;
    const succeeded = results.length - failed;
    toast(failed ? `${mode === 'move' ? 'Moved' : 'Copied'} ${succeeded}; ${failed} failed` : `${mode === 'move' ? 'Moved' : 'Copied'} ${succeeded} variables to ${target}`, failed ? 'warning' : 'success');
    setBusy(false);
    if (!failed) onComplete();
    else {
      setRemaining(jobs.filter((_, index) => results[index].status === 'rejected').map((job) => job.variable));
      setError('Some variables could not be changed. Check for existing keys in the target scope, then retry the remaining variables.');
    }
  };

  return (
    <Modal title="Change environment scope" busy={busy} onClose={onClose}>
      <form className="variable-form" onSubmit={submit}>
        <div className="modal__body">
          <p>{remaining.length} selected variable{remaining.length === 1 ? '' : 's'}{remaining.length !== variables.length ? ' remaining' : ''}.</p>
          <Field label="Target environment scope" hint="Use * for all environments, or enter a GitLab environment name or pattern.">
            {(control) => <>
              <input {...control} className="mono" list={scopeListId} maxLength={255} value={scope} onChange={(event) => setScope(event.target.value)} autoFocus />
              <datalist id={scopeListId}>{knownScopes.map((known) => <option key={known} value={known} />)}</datalist>
            </>}
          </Field>
          <fieldset>
            <legend>Action</legend>
            <label className="scope-action"><input type="radio" name="scope-action" checked={mode === 'move'} onChange={() => setMode('move')} /> Move variables and remove them from the current scope</label>
            <label className="scope-action"><input type="radio" name="scope-action" checked={mode === 'copy'} onChange={() => setMode('copy')} /> Copy variables and keep the originals</label>
          </fieldset>
          {mode === 'copy' && hiddenCount > 0 && <p className="form-error">{hiddenCount} selected variable{hiddenCount === 1 ? ' has' : 's have'} hidden values and cannot be copied.</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
        <footer className="modal__footer">
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="primary" busy={busy} disabled={affectedCount === 0 || (mode === 'copy' && hiddenCount > 0)}>{mode === 'move' ? 'Change scope' : 'Copy variables'}</Button>
        </footer>
      </form>
    </Modal>
  );
}
