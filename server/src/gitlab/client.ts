import { setTimeout as sleep } from 'node:timers/promises';
import { HttpError, toHttpError } from './errors.js';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_PAGE_SIZE = 100;
/** GitLab counts most limits per minute, so this outlasts one full window. */
const MAX_RATE_LIMIT_WAIT_MS = 90_000;
const FIRST_BACKOFF_MS = 5_000;

export type QueryParams = Record<string, string | number | boolean | undefined>;

export interface Page<T> {
  items: T[];
  nextPage: number | null;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  query?: QueryParams;
  body?: unknown;
}

/** GitLab does not always say how long to wait; back off exponentially when it does not. */
function rateLimitDelay(response: Response, attempt: number): number {
  const seconds = Number(response.headers.get('retry-after'));
  return seconds > 0 ? seconds * 1000 : FIRST_BACKOFF_MS * 2 ** attempt;
}

/** Thin wrapper over the GitLab REST API. Knows about HTTP, not about resources. */
export class GitlabClient {
  /** Shared by all requests, so that one hitting the rate limit holds back the others too. */
  private pausedUntil = 0;

  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
  ) {}

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const response = await this.send(path, options);
    if (response.status === 204) return undefined as T;
    return this.parse<T>(response);
  }

  async page<T>(path: string, query: QueryParams = {}): Promise<Page<T>> {
    const response = await this.send(path, { query });
    const nextPage = Number(response.headers.get('x-next-page'));
    return { items: await this.parse<T[]>(response), nextPage: nextPage || null };
  }

  async all<T>(path: string, query: QueryParams = {}): Promise<T[]> {
    const items: T[] = [];
    let page: number | null = 1;
    while (page) {
      const result: Page<T> = await this.page<T>(path, { ...query, page, per_page: MAX_PAGE_SIZE });
      items.push(...result.items);
      page = result.nextPage;
    }
    return items;
  }

  /** Waits and retries when rate limited. Safe for any method: GitLab rejects those requests unprocessed. */
  private async send(path: string, options: RequestOptions): Promise<Response> {
    const deadline = Date.now() + MAX_RATE_LIMIT_WAIT_MS;
    for (let attempt = 0; ; attempt++) {
      const pause = this.pausedUntil - Date.now();
      if (pause > 0) await sleep(pause);

      const response = await this.sendOnce(path, options);
      if (response.ok) return response;

      const resumeAt = Date.now() + rateLimitDelay(response, attempt);
      if (response.status !== 429 || resumeAt > deadline) throw await toHttpError(response);
      await response.body?.cancel();
      this.pausedUntil = Math.max(this.pausedUntil, resumeAt);
    }
  }

  private async sendOnce(path: string, { method = 'GET', query = {}, body }: RequestOptions): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(this.buildUrl(path, query), {
        method,
        headers: {
          Authorization: `Bearer ${this.token}`,
          Accept: 'application/json',
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        // Never follow redirects: the token must only reach the host the user chose.
        redirect: 'manual',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new HttpError(504, 'GitLab took too long to respond.');
      }
      throw new HttpError(502, 'Could not reach GitLab. Check the URL and your network connection.');
    }

    if (response.status >= 300 && response.status < 400) {
      throw new HttpError(502, 'GitLab redirected the request. Use the final URL of your instance, including https://.');
    }
    return response;
  }

  private buildUrl(path: string, query: QueryParams): string {
    const url = new URL(`${this.baseUrl}/api/v4${path}`);
    for (const [name, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(name, String(value));
    }
    return url.toString();
  }

  private async parse<T>(response: Response): Promise<T> {
    try {
      return (await response.json()) as T;
    } catch {
      throw new HttpError(502, 'The server did not answer like a GitLab API. Check the instance URL.');
    }
  }
}
