import type { Namespace, NamespaceKind, Page } from '../types';
import { http } from './http';

/** Lists of namespaces the sidebar can show. */
export type NamespaceListPath = '/groups' | '/projects' | `/groups/${number}/${'subgroups' | 'projects'}`;

export const listNamespaces = (path: NamespaceListPath, page: number, search: string) => {
  const query = new URLSearchParams({ page: String(page), ...(search && { search }) });
  return http<Page<Namespace>>('GET', `${path}?${query}`);
};

export const getNamespace = (kind: NamespaceKind, id: number) => http<Namespace>('GET', `/${kind}s/${id}`);
