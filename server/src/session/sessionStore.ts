import { randomBytes } from 'node:crypto';
import type { GitlabClient } from '../gitlab/client.js';
import type { getCurrentUser } from '../gitlab/namespaces.js';

export interface Session {
  client: GitlabClient;
  gitlabUrl: string;
  user: Awaited<ReturnType<typeof getCurrentUser>>;
}

/** Keeps sessions, and so access tokens, in memory only. A restart signs everyone out. */
export class SessionStore {
  private readonly sessions = new Map<string, { session: Session; expiresAt: number }>();

  constructor(readonly ttlMs: number) {}

  create(session: Session): string {
    this.removeExpired();
    const id = randomBytes(32).toString('base64url');
    this.sessions.set(id, { session, expiresAt: Date.now() + this.ttlMs });
    return id;
  }

  get(id: string | undefined): Session | undefined {
    const entry = id ? this.sessions.get(id) : undefined;
    return entry && entry.expiresAt > Date.now() ? entry.session : undefined;
  }

  delete(id: string | undefined): void {
    if (id) this.sessions.delete(id);
  }

  private removeExpired(): void {
    const now = Date.now();
    for (const [id, { expiresAt }] of this.sessions) {
      if (expiresAt <= now) this.sessions.delete(id);
    }
  }
}
