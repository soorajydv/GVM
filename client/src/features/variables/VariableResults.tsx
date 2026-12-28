import { Eye, EyeOff, Shield, ShieldOff } from 'lucide-react';
import { ApiError } from '../../api/http';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { Skeleton } from '../../components/Skeleton';
import type { useVariables } from '../../hooks/useVariables';
import type { Variable } from '../../types';
import { VariableList } from './VariableList';

interface VariableResultsProps {
  query: ReturnType<typeof useVariables>;
  variables: Variable[];
  selected: Set<string>;
  allFilteredSelected: boolean;
  onToggleAll: () => void;
  onToggleSelected: (variable: Variable) => void;
  onMask: () => void;
  onUnmask: () => void;
  onProtect: () => void;
  onUnprotect: () => void;
  revealSelected: boolean;
  onRevealSelected: () => void;
  onConcealSelected: () => void;
  bulkBusy: boolean;
  onCreate: () => void;
  onEdit: (variable: Variable) => void;
  onDelete: (variable: Variable) => void;
}

/** Picks what to show for the current state: loading, failed, empty, or the list. */
export function VariableResults({ query, variables, selected, allFilteredSelected, onToggleAll, onToggleSelected, onMask, onUnmask, onProtect, onUnprotect, revealSelected, onRevealSelected, onConcealSelected, bulkBusy, onCreate, onEdit, onDelete }: VariableResultsProps) {
  if (query.isPending) return <Skeleton rows={5} label="Loading variables" />;

  if (query.error) {
    const isForbidden = query.error instanceof ApiError && query.error.status === 403;
    return (
      <Notice
        tone="danger"
        title={isForbidden ? 'You cannot manage these variables' : 'Could not load variables'}
        action={<Button onClick={() => query.refetch()}>Try again</Button>}
      >
        {isForbidden
          ? 'You need the Maintainer role on a project or the Owner role on a group, and a token with the api scope.'
          : query.error.message}
      </Notice>
    );
  }

  if (query.data.length === 0) {
    return (
      <Notice
        title="No variables yet"
        action={
          <Button variant="primary" onClick={onCreate}>
            Add variable
          </Button>
        }
      >
        Variables you add here are available to CI/CD pipelines.
      </Notice>
    );
  }

  if (variables.length === 0) return <Notice title="No matching variables">Try changing the search or filters.</Notice>;
  const selectedCount = variables.filter((v) => selected.has(`${v.key}:${v.environmentScope}`)).length;
  return <>
    <div className="bulk-toolbar">
      <label className="select-all"><input type="checkbox" checked={allFilteredSelected} onChange={onToggleAll} /> Select all {variables.length} shown</label>
      {selectedCount > 0 && <>
        <span className="bulk-toolbar__count">{selectedCount} selected</span>
        <Button icon={Eye} disabled={bulkBusy} onClick={onUnmask}>Unmask</Button>
        <Button icon={EyeOff} disabled={bulkBusy} onClick={onMask}>Mask</Button>
        <Button icon={Shield} disabled={bulkBusy} onClick={onProtect}>Protect</Button>
        <Button icon={ShieldOff} disabled={bulkBusy} onClick={onUnprotect}>Unprotect</Button>
        <Button icon={Eye} onClick={onRevealSelected}>Show values</Button>
        <Button icon={EyeOff} onClick={onConcealSelected}>Hide values</Button>
      </>}
    </div>
    <VariableList variables={variables} selected={selected} onToggleSelected={onToggleSelected} revealSelected={revealSelected} onEdit={onEdit} onDelete={onDelete} />
  </>;
}
