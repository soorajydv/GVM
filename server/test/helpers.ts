import type { AddressInfo } from 'node:net';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { MOCK_TOKEN } from './mock/data.js';
import { createMockGitlab } from './mock/gitlab.js';

export async function listen(app: Express) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}`, close: () => server.close() };
}

/** Starts the app and a fresh mock GitLab, and returns a small API client. */
export async function startTestApp() {
  const gitlab = await listen(createMockGitlab());
  const app = await listen(createApp());
  let cookie = '';

  const api = async (method: string, path: string, body?: unknown) => {
    const response = await fetch(`${app.url}/api${path}`, {
      method,
      headers: { cookie, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0]!;
    const text = await response.text();
    return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
  };

  return {
    api,
    gitlabUrl: gitlab.url,
    connect: (token = MOCK_TOKEN) => api('POST', '/session', { gitlabUrl: `${gitlab.url}/`, token }),
    close: () => {
      app.close();
      gitlab.close();
    },
  };
}
