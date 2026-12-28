import type { GitlabClient, Page } from './client.js';
import type { GitlabGroup, GitlabProject, GitlabUser } from './types.js';

const PAGE_SIZE = 50;

export interface Namespace {
  kind: 'group' | 'project';
  id: number;
  name: string;
  fullName: string;
  path: string;
  webUrl: string;
}

const toGroup = (group: GitlabGroup): Namespace => ({
  kind: 'group',
  id: group.id,
  name: group.name,
  fullName: group.full_name,
  path: group.full_path,
  webUrl: group.web_url,
});

const toProject = (project: GitlabProject): Namespace => ({
  kind: 'project',
  id: project.id,
  name: project.name,
  fullName: project.name_with_namespace,
  path: project.path_with_namespace,
  webUrl: project.web_url,
});

const mapPage = <T, R>(page: Page<T>, map: (item: T) => R): Page<R> => ({ ...page, items: page.items.map(map) });

const listQuery = (page: number) => ({ page, per_page: PAGE_SIZE, order_by: 'name', sort: 'asc' });

export const getCurrentUser = async (client: GitlabClient) => {
  const { id, name, username } = await client.request<GitlabUser>('/user');
  return { id, name, username };
};

/** Top-level groups, or groups at any depth when searching. */
export const listGroups = async (client: GitlabClient, page: number, search?: string) =>
  mapPage(
    await client.page<GitlabGroup>('/groups', { ...listQuery(page), ...(search ? { search } : { top_level_only: true }) }),
    toGroup,
  );

export const listSubgroups = async (client: GitlabClient, groupId: number, page: number) =>
  mapPage(await client.page<GitlabGroup>(`/groups/${groupId}/subgroups`, listQuery(page)), toGroup);

export const listGroupProjects = async (client: GitlabClient, groupId: number, page: number) =>
  mapPage(
    await client.page<GitlabProject>(`/groups/${groupId}/projects`, {
      ...listQuery(page),
      simple: true,
      with_shared: false,
      archived: false,
    }),
    toProject,
  );

export const listProjects = async (client: GitlabClient, page: number, search?: string) =>
  mapPage(
    await client.page<GitlabProject>('/projects', {
      ...listQuery(page),
      membership: true,
      simple: true,
      archived: false,
      search,
      search_namespaces: search ? true : undefined,
    }),
    toProject,
  );

export const getGroup = async (client: GitlabClient, id: number) =>
  toGroup(await client.request<GitlabGroup>(`/groups/${id}`, { query: { with_projects: false } }));

export const getProject = async (client: GitlabClient, id: number) =>
  toProject(await client.request<GitlabProject>(`/projects/${id}`));
