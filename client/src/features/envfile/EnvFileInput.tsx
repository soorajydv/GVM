import { FileUp } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { parseEnv, type ParsedEnv } from './envFormat';

const MAX_BYTES = 1024 * 1024;

export interface LoadedEnvFile extends ParsedEnv {
  name: string;
  /** Changes on every load, even when the same file is chosen again. */
  loadId: string;
}

async function load(file: File): Promise<LoadedEnvFile> {
  if (file.size > MAX_BYTES) throw new Error('This file is larger than 1 MB, so it is probably not a .env file.');
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new Error('Could not read this file as text. Save it with UTF-8 encoding and try again.');
  }
  return { name: file.name, loadId: String(performance.now()), ...parseEnv(text) };
}

interface EnvFileInputProps {
  fileName?: string;
  disabled: boolean;
  onLoad: (file: LoadedEnvFile) => void;
}

export function EnvFileInput({ fileName, disabled, onLoad }: EnvFileInputProps) {
  const [error, setError] = useState<string>();

  const change = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const loaded = await load(file);
      setError(undefined);
      onLoad(loaded);
    } catch (problem) {
      setError((problem as Error).message);
    }
    // Lets the same file be chosen again after it was edited.
    input.value = '';
  };

  return (
    <div>
      <label className="env-file">
        <input type="file" disabled={disabled} onChange={change} />
        <FileUp size={18} aria-hidden />
        <span>{fileName ? `${fileName} (choose again to reload)` : 'Choose a .env file'}</span>
      </label>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
