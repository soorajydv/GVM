import { z } from 'zod';
import { env } from '../config/env.js';

const isAllowedHost = (url: URL) =>
  env.GITLAB_ALLOWED_HOSTS.length === 0 || env.GITLAB_ALLOWED_HOSTS.includes(url.host.toLowerCase());

const gitlabUrlSchema = z
  .url({ protocol: /^https?$/, error: 'Enter a full URL, such as https://gitlab.com' })
  .transform((value) => new URL(value))
  .refine(isAllowedHost, 'This GitLab host is not allowed by the server configuration')
  .transform((url) => `${url.origin}${url.pathname.replace(/\/+$/, '')}`);

export const connectSchema = z.object({
  gitlabUrl: gitlabUrlSchema,
  token: z.string().trim().min(1, 'Access token is required').regex(/^[\x21-\x7e]+$/, 'Access token has invalid characters'),
});
