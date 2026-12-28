/** Response shapes from the GitLab REST API (only the fields this app reads). */

export interface GitlabUser {
  id: number;
  name: string;
  username: string;
}

export interface GitlabGroup {
  id: number;
  name: string;
  full_name: string;
  full_path: string;
  web_url: string;
}

export interface GitlabProject {
  id: number;
  name: string;
  name_with_namespace: string;
  path_with_namespace: string;
  web_url: string;
}

export type VariableType = 'env_var' | 'file';

export interface GitlabVariable {
  key: string;
  value: string | null;
  variable_type: VariableType;
  protected: boolean;
  masked: boolean;
  hidden?: boolean;
  raw?: boolean;
  environment_scope?: string;
  description?: string | null;
}
