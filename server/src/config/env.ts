import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const envSchema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().positive().default(4000),
  GITLAB_DEFAULT_URL: z.url().default('https://gitlab.com'),
  GITLAB_ALLOWED_HOSTS: z
    .string()
    .default('')
    .transform((hosts) => hosts.split(',').map((host) => host.trim().toLowerCase()).filter(Boolean)),
  COOKIE_SECURE: z.stringbool().default(false),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(8),
});

export const env = envSchema.parse(process.env);
