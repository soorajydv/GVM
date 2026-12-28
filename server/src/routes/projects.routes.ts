import { Router } from 'express';
import { getProject, listProjects } from '../gitlab/namespaces.js';
import { clientOf } from '../middleware/requireSession.js';
import { idParamsSchema, listQuerySchema } from '../schemas/common.schema.js';

export const projectsRoutes = Router();

projectsRoutes.get('/', async (req, res) => {
  const { page, search } = listQuerySchema.parse(req.query);
  res.json(await listProjects(clientOf(res), page, search));
});

projectsRoutes.get('/:id', async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  res.json(await getProject(clientOf(res), id));
});
