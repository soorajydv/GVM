import { Download, Plus, RefreshCw, Upload } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import type { VariableOwner } from '../../api/variables';
import { Button } from '../../components/Button';
import { SearchInput } from '../../components/SearchInput';
import { useVariables } from '../../hooks/useVariables';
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
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const query = useVariables(owner);
  const { data: namespace } = useNamespace(owner);
  const knownScopes = [...new Set(['*', ...(query.data ?? []).map((variable) => variable.environmentScope)])];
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

      <VariableResults
        query={query}
        filter={filter}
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
