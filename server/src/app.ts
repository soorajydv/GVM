import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { serveClient } from './middleware/serveClient.js';
import { apiRoutes } from './routes/index.js';
import { SessionStore } from './session/sessionStore.js';

const HOUR_MS = 60 * 60 * 1000;

export function createApp(store = new SessionStore(env.SESSION_TTL_HOURS * HOUR_MS)): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiRoutes(store));
  serveClient(app);
  app.use(errorHandler);
  return app;
}
