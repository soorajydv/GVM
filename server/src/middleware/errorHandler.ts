import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../gitlab/errors.js';

/** Errors raised by Express itself (e.g. malformed JSON) carry a client error status. */
const isClientError = (error: unknown): error is { status: number } =>
  error instanceof Error && 'status' in error && Number(error.status) >= 400 && Number(error.status) < 500;

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message });
  } else if (error instanceof ZodError) {
    res.status(400).json({ message: error.issues.map((issue) => issue.message).join('. ') });
  } else if (isClientError(error)) {
    res.status(error.status).json({ message: 'The request could not be read.' });
  } else {
    console.error(error);
    res.status(500).json({ message: 'Something went wrong on the server.' });
  }
};
