import type { Variable } from '../../types';
import { VariableRow } from './VariableRow';

interface VariableListProps {
  variables: Variable[];
  selected: Set<string>;
  onToggleSelected: (variable: Variable) => void;
  revealSelected: boolean;
  onEdit: (variable: Variable) => void;
  onDelete: (variable: Variable) => void;
}

export function VariableList({ variables, selected, onToggleSelected, revealSelected, onEdit, onDelete }: VariableListProps) {
  return (
    <div className="variables">
      <div className="variables__head" aria-hidden>
        <span />
        <span className="variables__key-heading">Key <span aria-hidden>⌃⌄</span></span>
        <span>Value</span>
        <span>Environment</span>
        <span />
      </div>
      <ul>
        {variables.map((variable) => (
          <VariableRow
            key={`${variable.key}:${variable.environmentScope}`}
            variable={variable}
            selected={selected.has(`${variable.key}:${variable.environmentScope}`)}
            onToggleSelected={() => onToggleSelected(variable)}
            revealSelected={revealSelected}
            onEdit={() => onEdit(variable)}
            onDelete={() => onDelete(variable)}
          />
        ))}
      </ul>
    </div>
  );
}
