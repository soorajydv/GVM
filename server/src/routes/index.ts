import { Router } from 'express';
import { HttpError } from '../gitlab/errors.js';
import { requireSession } from '../middleware/requireSession.js';
import type { SessionStore } from '../session/sessionStore.js';
import { groupsRoutes } from './groups.routes.js';
import { projectsRoutes } from './projects.routes.js';
import { sessionRoutes } from './session.routes.js';
import { variablesRoutes } from './variables.routes.js';

export function apiRoutes(store: SessionStore): Router {
  const router = Router();

  // Responses contain secrets, so they must never be cached.
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.use('/session', sessionRoutes(store));
  router.use(requireSession(store));
  router.use('/groups/:id/variables', variablesRoutes('groups'));
  router.use('/projects/:id/variables', variablesRoutes('projects'));
  router.use('/groups', groupsRoutes);
  router.use('/projects', projectsRoutes);
  router.use(() => {
    throw new HttpError(404, 'Unknown API endpoint.');
  });

  return router;
}
