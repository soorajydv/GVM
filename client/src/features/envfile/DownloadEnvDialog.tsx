import { useState } from 'react';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Modal } from '../../components/Modal';
import type { Namespace, Variable } from '../../types';
import { serializeEnv } from './envFormat';

interface DownloadEnvDialogProps {
  namespace: Namespace;
  variables: Variable[];
  onClose: () => void;
}

function saveFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fileNameFor = (namespace: Namespace, scope: string) => {
  const base = namespace.path.split('/').at(-1);
  const suffix = scope === '*' ? '' : `.${scope.replace(/[^\w-]+/g, '_')}`;
  return `${base}${suffix}.env`;
};

export function DownloadEnvDialog({ namespace, variables, onClose }: DownloadEnvDialogProps) {
  const scopes = [...new Set(variables.map((variable) => variable.environmentScope))].sort();
  const [scope, setScope] = useState(scopes[0] ?? '*');
  const inScope = variables.filter((variable) => variable.environmentScope === scope);
  const hiddenCount = inScope.filter((variable) => variable.hidden).length;

  const download = () => {
    saveFile(fileNameFor(namespace, scope), serializeEnv(variables, namespace.kind, { path: namespace.path, scope }));
    onClose();
  };

  return (
    <Modal title="Download .env" onClose={onClose}>
      <div className="modal__body">
        <Field label="Environment scope" hint="Each environment is a separate file.">
          {(control) => (
            <select {...control} value={scope} onChange={(event) => setScope(event.target.value)}>
              {scopes.map((option) => (
                <option key={option} value={option}>
                  {option === '*' ? '* (all)' : option}
                </option>
              ))}
            </select>
          )}
        </Field>
        <p>
          The file has {inScope.length - hiddenCount} of {inScope.length} variables
          {hiddenCount > 0 && ' (GitLab does not reveal hidden values)'}. Values are saved as plain text, so keep it out
          of git.
        </p>
      </div>
      <footer className="modal__footer">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={download}>
          Download
        </Button>
      </footer>
    </Modal>
  );
}
