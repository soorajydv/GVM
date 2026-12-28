import { Router } from 'express';
import { env } from '../config/env.js';
import { GitlabClient } from '../gitlab/client.js';
import { getCurrentUser } from '../gitlab/namespaces.js';
import { connectSchema } from '../schemas/session.schema.js';
import { clearSessionCookie, readSessionId, setSessionCookie } from '../session/sessionCookie.js';
import type { Session, SessionStore } from '../session/sessionStore.js';

const toResponse = (session?: Session) => ({
  connection: session ? { gitlabUrl: session.gitlabUrl, user: session.user } : null,
  defaultGitlabUrl: env.GITLAB_DEFAULT_URL,
});

export function sessionRoutes(store: SessionStore): Router {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(toResponse(store.get(readSessionId(req))));
  });

  router.post('/', async (req, res) => {
    const { gitlabUrl, token } = connectSchema.parse(req.body);
    const client = new GitlabClient(gitlabUrl, token);
    const session: Session = { client, gitlabUrl, user: await getCurrentUser(client) };

    store.delete(readSessionId(req));
    setSessionCookie(res, store.create(session), store.ttlMs);
    res.status(201).json(toResponse(session));
  });

  router.delete('/', (req, res) => {
    store.delete(readSessionId(req));
    clearSessionCookie(res);
    res.status(204).end();
  });

  return router;
}
