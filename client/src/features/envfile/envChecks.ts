import type { EnvEntry } from './envFormat';

export interface CheckedEntry {
  line: number;
  key: string;
  value: string;
  /** False for a duplicate that loses to another line. */
  isUsed: boolean;
  /** True when picking this duplicate instead would give a different value. */
  canChoose: boolean;
  notes: string[];
}

interface CheckOptions {
  trim: boolean;
  /** For duplicate keys: the line to use, when it is not the last one. */
  chosenLines: ReadonlyMap<string, number>;
}

// Line breaks are kept: certificates and private keys need the one at the end.
const trimSpaces = (value: string) => value.replace(/^[^\S\r\n]+|[^\S\r\n]+$/g, '');

function describeDuplicates(entry: EnvEntry, others: EnvEntry[]): string {
  const lines = others.map(({ line }) => line).join(', ');
  const isSame = others.every(({ value }) => value === entry.value);
  return `Duplicate: also on line ${lines} with ${isSame ? 'the same' : 'a different'} value.`;
}

function describeValue(value: string): string[] {
  const notes: string[] = [];
  if (value === '') notes.push('The value is empty.');
  if (/^[^\s"']+["']$/.test(value)) notes.push('Ends with a quote that was never opened.');
  if (/\$\{\w+\}/.test(value)) notes.push('Refers to another variable. New variables store this as plain text.');
  return notes;
}

/** Cleans up values, settles duplicate keys, and notes anything that looks like a mistake. */
export function checkEntries(entries: EnvEntry[], { trim, chosenLines }: CheckOptions): CheckedEntry[] {
  const cleaned = entries.map((entry) => {
    const value = trim ? trimSpaces(entry.value) : entry.value;
    return { ...entry, value, wasTrimmed: entry.wasTrimmed || value !== entry.value };
  });

  return cleaned.map((entry) => {
    const { line, key, value } = entry;
    const sameKey = cleaned.filter((other) => other.key === key);
    const others = sameKey.filter((other) => other.line !== line);
    const used = sameKey.find((other) => other.line === chosenLines.get(key)) ?? sameKey.at(-1);
    const lookalike = cleaned.find((other) => other.key !== key && other.key.toLowerCase() === key.toLowerCase());

    const notes = describeValue(value);
    if (others.length > 0) notes.unshift(describeDuplicates(entry, others));
    if (lookalike) notes.push(`Differs from ${lookalike.key} on line ${lookalike.line} only by upper and lower case.`);
    if (entry.wasTrimmed) notes.push('Extra spaces removed.');

    const isUsed = used?.line === line;
    return { line, key, value, isUsed, canChoose: !isUsed && used?.value !== value, notes };
  });
}

export const usedEntries = (entries: CheckedEntry[]) => entries.filter((entry) => entry.isUsed);
