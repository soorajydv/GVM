import { Download, Plus, RefreshCw, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import type { VariableOwner } from '../../api/variables';
import { Button } from '../../components/Button';
import { SearchInput } from '../../components/SearchInput';
import { useVariables } from '../../hooks/useVariables';
import { useSaveVariable } from '../../hooks/useVariables';
import { useToast } from '../../components/Toaster';
import { useNamespace } from '../../hooks/useNamespaces';
import type { NamespaceKind, Variable } from '../../types';
import { DownloadEnvDialog } from '../envfile/DownloadEnvDialog';
import { ImportEnvDialog } from '../envfile/ImportEnvDialog';
import { DeleteVariableDialog } from './DeleteVariableDialog';
import { NamespaceHeader } from './NamespaceHeader';
import { VariableDialog } from './VariableDialog';
import { VariableResults } from './VariableResults';
import './variables.css';

type OpenDialog = { type: 'create' | 'import' | 'download' } | { type: 'edit' | 'delete'; variable: Variable } | null;

export function VariablesPage({ kind }: { kind: NamespaceKind }) {
  const id = Number(useParams().id);
  if (!Number.isInteger(id) || id <= 0) return <Navigate to="/" replace />;
  // Remounting per namespace resets the filter, dialogs and revealed values.
  return <NamespaceVariables key={`${kind}:${id}`} owner={{ kind, id }} />;
}

function NamespaceVariables({ owner }: { owner: VariableOwner }) {
  const [filter, setFilter] = useState('');
  const [environment, setEnvironment] = useState('all');
  const [protectedFilter, setProtectedFilter] = useState('all');
  const [maskedFilter, setMaskedFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [revealSelected, setRevealSelected] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const query = useVariables(owner);
  const save = useSaveVariable(owner);
  const toast = useToast();
  const { data: namespace } = useNamespace(owner);
  const knownScopes = [...new Set(['*', ...(query.data ?? []).map((variable) => variable.environmentScope)])];
  const filteredVariables = useMemo(() => (query.data ?? []).filter((variable) => {
    const textMatch = `${variable.key} ${variable.description} ${variable.environmentScope}`.toLowerCase().includes(filter.trim().toLowerCase());
    return textMatch && (environment === 'all' || variable.environmentScope === environment)
      && (protectedFilter === 'all' || String(variable.protected) === protectedFilter)
      && (maskedFilter === 'all' || String(variable.masked) === maskedFilter)
      && (visibilityFilter === 'all' || (visibilityFilter === 'hidden' ? variable.hidden : !variable.hidden));
  }), [query.data, filter, environment, protectedFilter, maskedFilter, visibilityFilter]);
  const selectedVariables = filteredVariables.filter((variable) => selected.has(`${variable.key}:${variable.environmentScope}`));
  const allFilteredSelected = filteredVariables.length > 0 && selectedVariables.length === filteredVariables.length;
  const toggleAll = () => setSelected((current) => {
    const next = new Set(current);
    if (allFilteredSelected) filteredVariables.forEach((v) => next.delete(`${v.key}:${v.environmentScope}`));
    else filteredVariables.forEach((v) => next.add(`${v.key}:${v.environmentScope}`));
    return next;
  });
  const updateSelected = async (field: 'masked' | 'protected', value: boolean) => {
    const results = await Promise.allSettled(selectedVariables.map((variable) => save.mutateAsync({
      mode: 'update', variable, input: { [field]: value },
    })));
    const failed = results.filter((result) => result.status === 'rejected').length;
    toast(failed ? `Updated ${results.length - failed}; ${failed} failed` : `Updated ${results.length} variables`, failed ? 'warning' : 'success');
    setSelected(new Set());
  };
  const closeDialog = () => setDialog(null);
  const openCreate = () => setDialog({ type: 'create' });

  return (
    <div className="variables-page">
      <NamespaceHeader owner={owner} />

      {query.data && (
        <div className="toolbar">
          <SearchInput value={filter} label="Filter by key, description or environment" onChange={setFilter} />
          <Button icon={RefreshCw} busy={query.isFetching} onClick={() => query.refetch()}>
            Refresh
          </Button>
          <Button
            icon={Download}
            disabled={!namespace || query.data.length === 0}
            onClick={() => setDialog({ type: 'download' })}
          >
            Download .env
          </Button>
          <Button icon={Upload} onClick={() => setDialog({ type: 'import' })}>
            Import .env
          </Button>
          <Button variant="primary" icon={Plus} onClick={openCreate}>
            Add variable
          </Button>
        </div>
      )}

      {query.data && query.data.length > 0 && (
        <div className="variable-filters" aria-label="Variable filters">
          <label>Environment<select value={environment} onChange={(event) => setEnvironment(event.target.value)}>
            <option value="all">All environments</option>
            {knownScopes.map((scope) => <option key={scope} value={scope}>{scope === '*' ? '* (all)' : scope}</option>)}
          </select></label>
          <label>Protection<select value={protectedFilter} onChange={(event) => setProtectedFilter(event.target.value)}>
            <option value="all">All</option><option value="true">Protected</option><option value="false">Unprotected</option>
          </select></label>
          <label>Masking<select value={maskedFilter} onChange={(event) => setMaskedFilter(event.target.value)}>
            <option value="all">All</option><option value="true">Masked</option><option value="false">Unmasked</option>
          </select></label>
          <label>Visibility<select value={visibilityFilter} onChange={(event) => setVisibilityFilter(event.target.value)}>
            <option value="all">All</option><option value="visible">Visible</option><option value="hidden">Hidden by GitLab</option>
          </select></label>
        </div>
      )}

      <VariableResults
        query={query}
        variables={filteredVariables}
        selected={selected}
        allFilteredSelected={allFilteredSelected}
        onToggleAll={toggleAll}
        onToggleSelected={(variable) => setSelected((current) => {
          const next = new Set(current); const key = `${variable.key}:${variable.environmentScope}`;
          if (next.has(key)) next.delete(key); else next.add(key); return next;
        })}
        revealSelected={revealSelected}
        onRevealSelected={() => setRevealSelected(true)}
        onConcealSelected={() => setRevealSelected(false)}
        onMask={() => updateSelected('masked', true)}
        onUnmask={() => updateSelected('masked', false)}
        onProtect={() => updateSelected('protected', true)}
        onUnprotect={() => updateSelected('protected', false)}
        bulkBusy={save.isPending}
        onCreate={openCreate}
        onEdit={(variable) => setDialog({ type: 'edit', variable })}
        onDelete={(variable) => setDialog({ type: 'delete', variable })}
      />

      {dialog?.type === 'create' && <VariableDialog owner={owner} knownScopes={knownScopes} onClose={closeDialog} />}
      {dialog?.type === 'import' && <ImportEnvDialog owner={owner} knownScopes={knownScopes} onClose={closeDialog} />}
      {dialog?.type === 'download' && namespace && query.data && (
        <DownloadEnvDialog namespace={namespace} variables={query.data} onClose={closeDialog} />
      )}
      {dialog?.type === 'edit' && (
        <VariableDialog owner={owner} variable={dialog.variable} knownScopes={knownScopes} onClose={closeDialog} />
      )}
      {dialog?.type === 'delete' && (
        <DeleteVariableDialog owner={owner} variable={dialog.variable} onClose={closeDialog} />
      )}
    </div>
  );
}
