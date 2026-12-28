import type { GitlabGroup, GitlabProject, GitlabVariable } from '../../src/gitlab/types.js';

export const MOCK_TOKEN = 'mock-token';

export type MockGroup = GitlabGroup & { parent_id: number | null };
export type MockProject = GitlabProject & { group_id: number };

const group = (id: number, name: string, parent?: MockGroup): MockGroup => {
  const path = name.toLowerCase().replaceAll(' ', '-');
  const full_path = parent ? `${parent.full_path}/${path}` : path;
  return {
    id,
    name,
    full_name: parent ? `${parent.full_name} / ${name}` : name,
    full_path,
    web_url: `https://gitlab.example.com/groups/${full_path}`,
    parent_id: parent?.id ?? null,
  };
};

const project = (id: number, name: string, parent: MockGroup): MockProject => ({
  id,
  name,
  name_with_namespace: `${parent.full_name} / ${name}`,
  path_with_namespace: `${parent.full_path}/${name}`,
  web_url: `https://gitlab.example.com/${parent.full_path}/${name}`,
  group_id: parent.id,
});

const variable = (key: string, value: string | null, extra: Partial<GitlabVariable> = {}): GitlabVariable => ({
  key,
  value,
  variable_type: 'env_var',
  protected: false,
  masked: false,
  hidden: false,
  raw: false,
  environment_scope: '*',
  description: null,
  ...extra,
});

export function createMockData() {
  const acme = group(1, 'Acme');
  const platform = group(2, 'Platform', acme);
  const payments = group(3, 'Payments', acme);
  const labs = group(4, 'Labs');

  return {
    groups: [acme, platform, payments, labs],
    projects: [
      project(101, 'storefront', acme),
      project(102, 'deploy-tools', platform),
      project(103, 'api-gateway', platform),
      project(104, 'billing-service', payments),
      project(105, 'experiments', labs),
    ],
    variables: new Map<string, GitlabVariable[]>([
      [
        'groups/1',
        [
          variable('DOCKER_REGISTRY', 'registry.example.com', { description: 'Shared by every pipeline' }),
          variable('SONAR_TOKEN', 'sqp_0123456789abcdef', { masked: true }),
        ],
      ],
      [
        'projects/101',
        [
          variable('API_BASE_URL', 'https://api.example.com', { environment_scope: 'production', protected: true }),
          variable('API_BASE_URL', 'https://staging.example.com', { environment_scope: 'staging' }),
          variable('DATABASE_PASSWORD', 'correct-horse-battery', {
            masked: true,
            protected: true,
            raw: true,
            description: 'Rotated every quarter by the platform team',
          }),
          variable('KUBECONFIG', 'apiVersion: v1\nkind: Config\nclusters: []\n', { variable_type: 'file' }),
          variable('NODE_ENV', 'production'),
          variable('STRIPE_SECRET', null, { masked: true, hidden: true, environment_scope: 'production' }),
        ],
      ],
    ]),
  };
}
