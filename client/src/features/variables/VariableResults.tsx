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
  onToggleSelected: (variable: Variable) => void;
  revealSelected: boolean;
  onCreate: () => void;
  onEdit: (variable: Variable) => void;
  onDelete: (variable: Variable) => void;
}

/** Picks what to show for the current state: loading, failed, empty, or the list. */
export function VariableResults({ query, variables, selected, onToggleSelected, revealSelected, onCreate, onEdit, onDelete }: VariableResultsProps) {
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
  return <VariableList variables={variables} selected={selected} onToggleSelected={onToggleSelected} revealSelected={revealSelected} onEdit={onEdit} onDelete={onDelete} />;
}
