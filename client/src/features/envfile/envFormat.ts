import type { Variable } from '../../types';

export interface EnvEntry {
  line: number;
  key: string;
  value: string;
  /** Spaces around an unquoted value were dropped, as the .env syntax requires. */
  wasTrimmed: boolean;
}

export interface EnvLineError {
  line: number;
  key?: string;
  message: string;
}

/** Where a downloaded file came from, as recorded in its header comments. */
export interface EnvSource {
  path?: string;
  scope?: string;
}

export interface ParsedEnv {
  /** In file order. A key that is set twice appears twice. */
  entries: EnvEntry[];
  errors: EnvLineError[];
  source: EnvSource;
}

const BLANK_OR_COMMENT = /[ \t]*(?:#.*)?(?:\n|$)/y;
const ASSIGNMENT = /[ \t]*(?:export[ \t]+)?([A-Za-z0-9_]+)[ \t]*=/y;
const QUOTED = /[ \t]*(?:"((?:[^"\\]|\\[^])*)"|'([^']*)'|`([^`]*)`)[ \t]*(?:#.*)?(?:\n|$)/y;
const STARTS_WITH_QUOTE = /[ \t]*["'`]/y;
const REST_OF_LINE = /(.*)(?:\n|$)/y;

const SAFE_UNQUOTED = /^[\w./:@%+,=-]*$/;
const ESCAPES: Record<string, string> = { n: '\n', r: '\r', '"': '"', '\\': '\\', $: '$', '`': '`' };

const unescape = (text: string) => text.replace(/\\([^])/g, (match, char: string) => ESCAPES[char] ?? match);
const stripInlineComment = (text: string) => text.replace(/[ \t]+#.*$/, '');

function readSource(text: string): EnvSource {
  return {
    path: /^# (?:project|group): (.+)$/m.exec(text)?.[1]?.trim(),
    scope: /^# environment: (.+)$/m.exec(text)?.[1]?.trim(),
  };
}

/** Parses the usual .env syntax: comments, `export`, quotes and multi-line quoted values. */
export function parseEnv(input: string): ParsedEnv {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const entries: EnvEntry[] = [];
  const errors: EnvLineError[] = [];
  let position = 0;

  const read = (pattern: RegExp) => {
    pattern.lastIndex = position;
    const match = pattern.exec(text);
    if (match) position = pattern.lastIndex;
    return match;
  };
  const isNext = (pattern: RegExp) => {
    pattern.lastIndex = position;
    return pattern.test(text);
  };

  while (position < text.length) {
    if (read(BLANK_OR_COMMENT)) continue;
    const line = text.slice(0, position).split('\n').length;

    const key = read(ASSIGNMENT)?.[1];
    if (!key) {
      errors.push({ line, message: 'Expected NAME=value, with only letters, digits and underscores in the name.' });
      read(REST_OF_LINE);
      continue;
    }

    const quoted = read(QUOTED);
    if (quoted) {
      const value = quoted[1] !== undefined ? unescape(quoted[1]) : (quoted[2] ?? quoted[3] ?? '');
      entries.push({ line, key, value, wasTrimmed: false });
    } else if (isNext(STARTS_WITH_QUOTE)) {
      errors.push({ line, key, message: 'A quote is not closed, or there is text after the closing quote.' });
      read(REST_OF_LINE);
    } else {
      const text = stripInlineComment(read(REST_OF_LINE)?.[1] ?? '');
      const value = text.trim();
      entries.push({ line, key, value, wasTrimmed: value !== text });
    }
  }

  return { entries, errors, source: readSource(text) };
}

function quote(value: string): string {
  if (SAFE_UNQUOTED.test(value)) return value;
  if (!/['\r]/.test(value)) return `'${value}'`;
  const escaped = value.replace(/[\\"$`]/g, '\\$&').replaceAll('\n', '\\n').replaceAll('\r', '\\r');
  return `"${escaped}"`;
}

const toLine = ({ key, value }: Variable) =>
  value === null
    ? `# ${key} is hidden by GitLab. To replace it, add a line with ${key}= and the new value.`
    : `${key}=${quote(value)}`;

export function serializeEnv(variables: Variable[], kind: string, source: Required<EnvSource>): string {
  return [
    '# GitLab CI/CD variables. Edit the values, then import this file to update GitLab.',
    `# ${kind}: ${source.path}`,
    `# environment: ${source.scope}`,
    '',
    ...variables.filter((variable) => variable.environmentScope === source.scope).map(toLine),
    '',
  ].join('\n');
}
