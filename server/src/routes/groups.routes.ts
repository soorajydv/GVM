import { Router } from 'express';
import { getGroup, listGroupProjects, listGroups, listSubgroups } from '../gitlab/namespaces.js';
import { clientOf } from '../middleware/requireSession.js';
import { idParamsSchema, listQuerySchema } from '../schemas/common.schema.js';

export const groupsRoutes = Router();

groupsRoutes.get('/', async (req, res) => {
  const { page, search } = listQuerySchema.parse(req.query);
  res.json(await listGroups(clientOf(res), page, search));
});

groupsRoutes.get('/:id', async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  res.json(await getGroup(clientOf(res), id));
});

groupsRoutes.get('/:id/subgroups', async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const { page } = listQuerySchema.parse(req.query);
  res.json(await listSubgroups(clientOf(res), id, page));
});

groupsRoutes.get('/:id/projects', async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const { page } = listQuerySchema.parse(req.query);
  res.json(await listGroupProjects(clientOf(res), id, page));
});
