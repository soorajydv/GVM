import type { Variable } from '../../types';
import { VariableRow } from './VariableRow';

interface VariableListProps {
  variables: Variable[];
  onEdit: (variable: Variable) => void;
  onDelete: (variable: Variable) => void;
}

export function VariableList({ variables, onEdit, onDelete }: VariableListProps) {
  return (
    <div className="variables">
      <div className="variables__head" aria-hidden>
        <span>Key</span>
        <span>Value</span>
        <span>Environment</span>
      </div>
      <ul>
        {variables.map((variable) => (
          <VariableRow
            key={`${variable.key}:${variable.environmentScope}`}
            variable={variable}
            onEdit={() => onEdit(variable)}
            onDelete={() => onDelete(variable)}
          />
        ))}
      </ul>
    </div>
  );
}
