import { Choice } from '../../components/Choice';

export interface ImportSettings {
  trim: boolean;
  maskNew: boolean;
  deleteMissing: boolean;
}

export const DEFAULT_SETTINGS: ImportSettings = { trim: true, maskNew: false, deleteMissing: false };

interface ImportOptionsProps {
  settings: ImportSettings;
  missingCount: number;
  disabled: boolean;
  onChange: (changes: Partial<ImportSettings>) => void;
}

export function ImportOptions({ settings, missingCount, disabled, onChange }: ImportOptionsProps) {
  return (
    <fieldset disabled={disabled}>
      <legend>Options</legend>
      <Choice
        type="checkbox"
        label="Trim spaces"
        hint="Removes spaces at the start and end of values, even inside quotes. Line breaks are kept."
        checked={settings.trim}
        onChange={(event) => onChange({ trim: event.target.checked })}
      />
      <Choice
        type="checkbox"
        label="Mask new variables"
        hint="Hides them in job logs. Values under 8 characters or with spaces stay visible."
        checked={settings.maskNew}
        onChange={(event) => onChange({ maskNew: event.target.checked })}
      />
      {missingCount > 0 && (
        <Choice
          type="checkbox"
          label={`Delete variables that are not in the file (${missingCount})`}
          hint="Hidden variables are kept. Deleting cannot be undone."
          checked={settings.deleteMissing}
          onChange={(event) => onChange({ deleteMissing: event.target.checked })}
        />
      )}
    </fieldset>
  );
}
