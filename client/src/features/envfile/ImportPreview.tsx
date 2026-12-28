import { useState } from 'react';
import { PreviewItem } from './PreviewItem';
import { isChange, isIssue, type PreviewRow } from './previewRows';

const FILTERS = [
  { label: 'All', includes: () => true },
  { label: 'Changes', includes: isChange },
  { label: 'Issues', includes: isIssue },
];

interface ImportPreviewProps {
  rows: PreviewRow[];
  failures?: Map<string, string>;
  disabled: boolean;
  onChooseLine: (key: string, line: number) => void;
}

export function ImportPreview({ rows, failures, disabled, onChooseLine }: ImportPreviewProps) {
  const [filter, setFilter] = useState(FILTERS[0]!);
  const [showValues, setShowValues] = useState(false);
  const visibleRows = rows.filter(filter.includes);

  return (
    <section aria-label="Preview">
      <div className="plan__toolbar">
        <div className="segmented">
          {FILTERS.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={option === filter}
              onClick={() => setFilter(option)}
            >
              {option.label} ({rows.filter(option.includes).length})
            </button>
          ))}
        </div>
        <label className="plan__toggle">
          <input type="checkbox" checked={showValues} onChange={(event) => setShowValues(event.target.checked)} />
          Show values
        </label>
      </div>
      {visibleRows.length === 0 ? (
        <p className="plan__none">Nothing here.</p>
      ) : (
        <ul className="plan" tabIndex={0} aria-label="Lines in the file">
          {visibleRows.map((row) => (
            <PreviewItem
              key={`${row.line ?? 'gitlab'}:${row.key ?? ''}`}
              row={row}
              failure={row.key && isChange(row) ? failures?.get(row.key) : undefined}
              showValues={showValues}
              disabled={disabled}
              onChoose={() => row.key && row.line && onChooseLine(row.key, row.line)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
