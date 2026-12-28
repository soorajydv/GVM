import express, { type Express, type Request, type Response } from 'express';
import type { GitlabVariable } from '../../src/gitlab/types.js';
import { createMockData, MOCK_TOKEN } from './data.js';

/** Group whose variables the mock user may not read, to exercise permission errors. */
export const FORBIDDEN_GROUP_ID = 4;

const matchesSearch = (path: string, search: unknown) => !search || path.includes(String(search).toLowerCase());

function sendPage<T>(req: Request, res: Response, items: T[]) {
  const page = Number(req.query.page ?? 1);
  const perPage = Number(req.query.per_page ?? 20);
  const end = page * perPage;
  res.set('X-Next-Page', end < items.length ? String(page + 1) : '');
  res.json(items.slice(end - perPage, end));
}

/** In-memory stand-in for the parts of the GitLab API the server uses. */
export function createMockGitlab(): Express {
  const { groups, projects, variables } = createMockData();
  const app = express();
  app.set('query parser', 'extended');
  app.use(express.json());

  const api = express.Router();
  app.use('/api/v4', api);

  api.use((req, res, next) => {
    if (req.headers.authorization === `Bearer ${MOCK_TOKEN}`) next();
    else res.status(401).json({ message: '401 Unauthorized' });
  });

  api.get('/user', (_req, res) => void res.json({ id: 7, name: 'Demo User', username: 'demo' }));

  api.get('/groups', (req, res) =>
    sendPage(
      req,
      res,
      groups.filter(
        (g) => (req.query.top_level_only !== 'true' || !g.parent_id) && matchesSearch(g.full_path, req.query.search),
      ),
    ),
  );
  api.get('/groups/:id/subgroups', (req, res) =>
    sendPage(req, res, groups.filter((g) => g.parent_id === Number(req.params.id))),
  );
  api.get('/groups/:id/projects', (req, res) =>
    sendPage(req, res, projects.filter((p) => p.group_id === Number(req.params.id))),
  );
  api.get('/projects', (req, res) =>
    sendPage(req, res, projects.filter((p) => matchesSearch(p.path_with_namespace, req.query.search))),
  );

  for (const [owner, items] of [['groups', groups], ['projects', projects]] as const) {
    api.get(`/${owner}/:id`, (req, res) => {
      const item = items.find(({ id }) => id === Number(req.params.id));
      if (item) res.json(item);
      else res.status(404).json({ message: '404 Not Found' });
    });
    api.use(`/${owner}/:id/variables`, variableRoutes(owner, variables));
  }

  return app;
}

function variableRoutes(owner: string, store: Map<string, GitlabVariable[]>) {
  const router = express.Router({ mergeParams: true });

  const listOf = (req: Request) => {
    const id = `${owner}/${(req.params as { id: string }).id}`;
    if (!store.has(id)) store.set(id, []);
    return store.get(id)!;
  };
  const find = (req: Request) => {
    const scope = (req.query.filter as { environment_scope?: string } | undefined)?.environment_scope;
    return listOf(req).find(
      (v) => v.key === (req.params as { key: string }).key && (!scope || v.environment_scope === scope),
    );
  };
  const validationError = (v: GitlabVariable) =>
    v.masked && v.value !== null && !/^\S{8,}$/.test(v.value) ? { message: { value: ['is invalid'] } } : null;

  router.use((req, res, next) => {
    const isForbidden = owner === 'groups' && Number((req.params as { id: string }).id) === FORBIDDEN_GROUP_ID;
    if (isForbidden) res.status(403).json({ message: '403 Forbidden' });
    else next();
  });

  router.get('/', (req, res) => sendPage(req, res, listOf(req)));

  router.post('/', (req, res) => {
    const { masked_and_hidden: hidden = false, ...input } = req.body;
    const variable: GitlabVariable = { environment_scope: '*', ...input, hidden, masked: hidden || input.masked };
    const isTaken = listOf(req).some(
      (v) => v.key === variable.key && v.environment_scope === variable.environment_scope,
    );
    const problem = isTaken
      ? { message: { key: [`(${variable.key}) has already been taken`] } }
      : validationError(variable);
    if (problem) return void res.status(400).json(problem);

    if (hidden) variable.value = null;
    listOf(req).push(variable);
    res.status(201).json(variable);
  });

  router.get('/:key', (req, res) => {
    const variable = find(req);
    if (variable) res.json(variable);
    else res.status(404).json({ message: '404 Variable Not Found' });
  });

  router.put('/:key', (req, res) => {
    const variable = find(req);
    if (!variable) return void res.status(404).json({ message: '404 Variable Not Found' });
    const next = { ...variable, ...req.body };
    const problem = validationError(next);
    if (problem) return void res.status(400).json(problem);
    if (variable.hidden) next.value = null;
    res.json(Object.assign(variable, next));
  });

  router.delete('/:key', (req, res) => {
    const variable = find(req);
    if (!variable) return void res.status(404).json({ message: '404 Variable Not Found' });
    listOf(req).splice(listOf(req).indexOf(variable), 1);
    res.status(204).end();
  });

  return router;
}
