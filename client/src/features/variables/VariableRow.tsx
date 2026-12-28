import { Pencil, Trash2 } from 'lucide-react';
import { IconButton } from '../../components/Button';
import type { Variable } from '../../types';
import { VariableValue } from './VariableValue';

interface VariableRowProps {
  variable: Variable;
  selected: boolean;
  onToggleSelected: () => void;
  revealSelected: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

const tagsOf = (variable: Variable): string[] =>
  [
    variable.variableType === 'file' && 'File',
    variable.protected && 'Protected',
    variable.masked && !variable.hidden && 'Masked',
    variable.hidden && 'Hidden',
    variable.raw && 'Not expanded',
  ].filter((tag) => tag !== false);

export function VariableRow({ variable, selected, onToggleSelected, revealSelected, onEdit, onDelete }: VariableRowProps) {
  const tags = tagsOf(variable);
  return (
    <li className="variable">
      <label className="variable__select"><input type="checkbox" checked={selected} onChange={onToggleSelected} aria-label={`Select ${variable.key} (${variable.environmentScope})`} /></label>
      <div className="variable__key">
        <span className="mono">{variable.key}</span>
        {variable.description && <p>{variable.description}</p>}
        {tags.length > 0 && (
          <div className="variable__tags">
            {tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        )}
      </div>
      <div className="variable__value">
        <VariableValue variable={variable} reveal={selected && revealSelected} />
      </div>
      <div className="variable__scope mono" title="Environment scope">
        {variable.environmentScope === '*' ? '* (all)' : variable.environmentScope}
      </div>
      <div className="variable__actions">
        <IconButton icon={Pencil} label={`Edit ${variable.key}`} onClick={onEdit} />
        <IconButton icon={Trash2} label={`Delete ${variable.key}`} className="icon-button--danger" onClick={onDelete} />
      </div>
    </li>
  );
}
