import { ApiError } from '../../api/http';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { Skeleton } from '../../components/Skeleton';
import type { useVariables } from '../../hooks/useVariables';
import type { Variable } from '../../types';
import { VariableList } from './VariableList';

interface VariableResultsProps {
  query: ReturnType<typeof useVariables>;
  filter: string;
  onCreate: () => void;
  onEdit: (variable: Variable) => void;
  onDelete: (variable: Variable) => void;
}

function matches(variable: Variable, filter: string) {
  const text = `${variable.key} ${variable.description} ${variable.environmentScope}`.toLowerCase();
  return text.includes(filter.trim().toLowerCase());
}

/** Picks what to show for the current state: loading, failed, empty, or the list. */
export function VariableResults({ query, filter, onCreate, onEdit, onDelete }: VariableResultsProps) {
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

  const visible = query.data.filter((variable) => matches(variable, filter));
  if (visible.length === 0) return <Notice title="No matching variables">Try a different filter.</Notice>;
  return <VariableList variables={visible} onEdit={onEdit} onDelete={onDelete} />;
}
