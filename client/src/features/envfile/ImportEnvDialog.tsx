import { useId, useState } from 'react';
import type { VariableOwner } from '../../api/variables';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toaster';
import { useImportVariables } from '../../hooks/useImportVariables';
import { useNamespace } from '../../hooks/useNamespaces';
import { useVariables } from '../../hooks/useVariables';
import type { Variable } from '../../types';
import { checkEntries, usedEntries } from './envChecks';
import { EnvFileInput, type LoadedEnvFile } from './EnvFileInput';
import { DEFAULT_SETTINGS, ImportOptions, type ImportSettings } from './ImportOptions';
import { buildImportPlan } from './importPlan';
import { ImportPreview } from './ImportPreview';
import { buildPreviewRows } from './previewRows';
import './envfile.css';

interface ImportEnvDialogProps {
  owner: VariableOwner;
  knownScopes: string[];
  onClose: () => void;
}

interface PreviewInput {
  file: LoadedEnvFile;
  variables: Variable[];
  scope: string;
  settings: ImportSettings;
  chosenLines: ReadonlyMap<string, number>;
  applied?: Set<string>;
}

function buildPreview({ file, variables, scope, settings, chosenLines, applied }: PreviewInput) {
  const entries = checkEntries(file.entries, { trim: settings.trim, chosenLines });
  const plan = buildImportPlan({ ...settings, entries: usedEntries(entries), variables, scope });
  // A replaced hidden value cannot be compared, so leave out what was already applied.
  const changes = plan.changes.filter(({ key }) => !applied?.has(key));
  return { changes, missing: plan.missing, rows: buildPreviewRows(entries, file.errors, { ...plan, changes }) };
}

const countOf = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export function ImportEnvDialog({ owner, knownScopes, onClose }: ImportEnvDialogProps) {
  const [file, setFile] = useState<LoadedEnvFile>();
  const [scope, setScope] = useState('*');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [chosenLines, setChosenLines] = useState<ReadonlyMap<string, number>>(new Map());
  const scopeListId = useId();

  const variables = useVariables(owner);
  const { data: namespace } = useNamespace(owner);
  const importer = useImportVariables(owner);
  const toast = useToast();

  const { applied, failures } = importer.data ?? {};
  const targetScope = scope.trim() || '*';
  const preview =
    file && variables.data
      ? buildPreview({ file, variables: variables.data, scope: targetScope, settings, chosenLines, applied })
      : undefined;
  const changes = preview?.changes ?? [];
  const errorCount = file?.errors.length ?? 0;
  const isOtherSource = Boolean(file?.source.path && namespace && file.source.path !== namespace.path);
  const busy = importer.isPending;

  const changeSettings = (update: Partial<ImportSettings>) => {
    importer.reset();
    setSettings((current) => ({ ...current, ...update }));
  };
  const changeScope = (next: string) => {
    changeSettings({ deleteMissing: false });
    setScope(next);
  };
  const chooseLine = (key: string, line: number) => {
    importer.reset();
    setChosenLines((current) => new Map(current).set(key, line));
  };
  const loadFile = (loaded: LoadedEnvFile) => {
    changeScope(loaded.source.scope ?? scope);
    setChosenLines(new Map());
    setFile(loaded);
    // Compare with what is in GitLab now, not with what was loaded earlier.
    void variables.refetch();
  };

  const apply = () =>
    importer.mutate(
      { changes, scope: targetScope },
      {
        onSuccess: (result) => {
          if (result.failures.size > 0) return;
          toast(`${countOf(result.applied.size, 'variable')} changed in ${namespace?.name ?? 'GitLab'}`);
          onClose();
        },
      },
    );

  return (
    <Modal title={`Import .env into ${namespace?.name ?? owner.kind}`} wide busy={busy} onClose={onClose}>
      <div className="modal__body">
        <EnvFileInput fileName={file?.name} disabled={busy} onLoad={loadFile} />

        {isOtherSource && (
          <p className="env-warning" role="alert">
            This file was downloaded from <strong>{file?.source.path}</strong>, but you are importing it into{' '}
            <strong>{namespace?.path}</strong>.
          </p>
        )}
        {variables.error && (
          <p className="form-error" role="alert">
            {variables.error.message}
          </p>
        )}

        {preview && (
          <>
            <Field label="Environment scope" hint="Only variables in this environment are compared and changed.">
              {(control) => (
                <>
                  <input
                    {...control}
                    className="mono"
                    list={scopeListId}
                    maxLength={255}
                    disabled={busy}
                    value={scope}
                    onChange={(event) => changeScope(event.target.value)}
                  />
                  <datalist id={scopeListId}>
                    {knownScopes.map((known) => (
                      <option key={known} value={known} />
                    ))}
                  </datalist>
                </>
              )}
            </Field>
            <ImportPreview key={file?.loadId} rows={preview.rows} failures={failures} disabled={busy} onChooseLine={chooseLine} />
            <ImportOptions
              settings={settings}
              missingCount={preview.missing.length}
              disabled={busy}
              onChange={changeSettings}
            />
          </>
        )}
      </div>

      <footer className="modal__footer">
        {errorCount > 0 && (
          <p className="form-error" role="alert">
            {countOf(errorCount, 'line')} could not be read. Fix the file and choose it again to continue.
          </p>
        )}
        {importer.error && (
          <p className="form-error" role="alert">
            The import did not start. {importer.error.message}
          </p>
        )}
        {applied && failures && failures.size > 0 && (
          <p className="form-error" role="alert">
            {applied.size} changed, {failures.size} failed. See the preview for details.
          </p>
        )}
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant={settings.deleteMissing ? 'danger' : 'primary'}
          busy={busy || (preview && variables.isFetching)}
          disabled={changes.length === 0 || errorCount > 0 || Boolean(variables.error)}
          onClick={apply}
        >
          {busy
            ? `Applying ${importer.finishedCount} of ${importer.variables.changes.length}`
            : `Apply ${countOf(changes.length, 'change')}`}
        </Button>
      </footer>
    </Modal>
  );
}
