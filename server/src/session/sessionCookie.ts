import type { CookieOptions, Request, Response } from 'express';
import { env } from '../config/env.js';

const COOKIE_NAME = 'gvm_session';

const options: CookieOptions = { httpOnly: true, sameSite: 'strict', secure: env.COOKIE_SECURE, path: '/api' };

export const readSessionId = (req: Request): string | undefined => req.cookies[COOKIE_NAME];

export const setSessionCookie = (res: Response, id: string, maxAge: number) =>
  res.cookie(COOKIE_NAME, id, { ...options, maxAge });

export const clearSessionCookie = (res: Response) => res.clearCookie(COOKIE_NAME, options);
