import { HttpError, toHttpError } from './errors.js';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_PAGE_SIZE = 100;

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

/** Thin wrapper over the GitLab REST API. Knows about HTTP, not about resources. */
export class GitlabClient {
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

  private async send(path: string, { method = 'GET', query = {}, body }: RequestOptions): Promise<Response> {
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
    if (!response.ok) throw await toHttpError(response);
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
