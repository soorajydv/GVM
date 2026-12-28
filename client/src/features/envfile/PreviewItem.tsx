import { Button } from '../../components/Button';
import type { PreviewRow, RowStatus } from './previewRows';

const STATUS_LABELS: Record<RowStatus, string> = {
  create: 'Add',
  update: 'Update',
  delete: 'Delete',
  same: 'No change',
  ignored: 'Not used',
  skipped: 'Skipped',
  error: 'Error',
  missing: 'Not in file',
};

interface PreviewItemProps {
  row: PreviewRow;
  failure?: string;
  showValues: boolean;
  disabled: boolean;
  onChoose: () => void;
}

export function PreviewItem({ row, failure, showValues, disabled, onChoose }: PreviewItemProps) {
  return (
    <li>
      <span className="plan__line">{row.line}</span>
      <span className={`plan__status plan__status--${row.status}`}>{STATUS_LABELS[row.status]}</span>
      <div className="plan__detail">
        <span className="mono">{row.key ?? `Line ${row.line}`}</span>
        {showValues && (
          <div className="plan__values mono">
            {row.before !== undefined && <del>{row.before || '(empty)'}</del>}
            {row.after !== undefined && <ins>{row.after || '(empty)'}</ins>}
          </div>
        )}
        {[row.problem, failure].filter(Boolean).map((message) => (
          <p key={message} className="field__error">
            {message}
          </p>
        ))}
        {row.notes.map((note) => (
          <p key={note} className="plan__note">
            {note}
          </p>
        ))}
        {row.canChoose && (
          <Button disabled={disabled} onClick={onChoose}>
            Use line {row.line} instead
          </Button>
        )}
      </div>
    </li>
  );
}
