import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type Express } from 'express';

const clientDir = fileURLToPath(new URL('../../../client/dist', import.meta.url));

/** Serves the built frontend, when there is one, with a fallback for client-side routes. */
export function serveClient(app: Express): void {
  if (!existsSync(clientDir)) return;
  app.use(express.static(clientDir));
  app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: clientDir }));
}
