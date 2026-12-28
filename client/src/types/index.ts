export type NamespaceKind = 'group' | 'project';

export interface Namespace {
  kind: NamespaceKind;
  id: number;
  name: string;
  fullName: string;
  path: string;
  webUrl: string;
}

export interface Page<T> {
  items: T[];
  nextPage: number | null;
}

export type VariableType = 'env_var' | 'file';

export interface VariableAttributes {
  variableType: VariableType;
  protected: boolean;
  masked: boolean;
  raw: boolean;
  environmentScope: string;
  description: string;
}

export interface Variable extends VariableAttributes {
  key: string;
  /** Null when hidden: GitLab never returns the value again. */
  value: string | null;
  hidden: boolean;
}

export interface CreateVariableInput extends VariableAttributes {
  key: string;
  value: string;
  hidden: boolean;
}

/** Anything left out keeps its stored value. */
export interface UpdateVariableInput extends Partial<VariableAttributes> {
  value?: string;
}

export interface Connection {
  gitlabUrl: string;
  user: { id: number; name: string; username: string };
}

export interface SessionState {
  connection: Connection | null;
  defaultGitlabUrl: string;
}
