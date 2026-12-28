/** An error whose message is safe and useful to show to the user. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  401: 'GitLab rejected the access token. It may be expired or revoked.',
  403: 'Your GitLab role or token scope does not allow this.',
  404: 'Not found in GitLab, or you do not have access to it.',
  429: 'GitLab is rate limiting requests. Wait a moment and try again.',
};

/** GitLab reports errors as a string, or as `{ field: ["problem", ...] }`. */
function describe(detail: unknown): string | undefined {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map(String).join(', ');
  if (detail && typeof detail === 'object') {
    return Object.entries(detail)
      .map(([field, problems]) => `${field} ${describe(problems) ?? ''}`.trim())
      .join('; ');
  }
  return undefined;
}

export async function toHttpError(response: Response): Promise<HttpError> {
  const fallback = FALLBACK_MESSAGES[response.status];
  if (fallback) return new HttpError(response.status, fallback);

  if (response.status >= 500) {
    return new HttpError(502, `GitLab had a problem handling the request (${response.status}).`);
  }

  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  const detail = describe(body?.message ?? body?.error);
  return new HttpError(response.status, detail ? `GitLab: ${detail}` : `GitLab returned ${response.status}.`);
}
