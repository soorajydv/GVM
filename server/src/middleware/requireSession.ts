import type { RequestHandler, Response } from 'express';
import { HttpError } from '../gitlab/errors.js';
import { readSessionId } from '../session/sessionCookie.js';
import type { Session, SessionStore } from '../session/sessionStore.js';

export const requireSession =
  (store: SessionStore): RequestHandler =>
  (req, res, next) => {
    const session = store.get(readSessionId(req));
    if (!session) throw new HttpError(401, 'Connect to GitLab to continue.');
    res.locals.session = session;
    next();
  };

export const clientOf = (res: Response) => (res.locals.session as Session).client;
