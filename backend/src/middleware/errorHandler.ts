import { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { Error as MongooseError } from 'mongoose';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

export const notFound = (req: Request, _res: Response, next: NextFunction) =>
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction) => {
  let status = 500;
  let message = 'Internal server error';
  let details: unknown;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof TokenExpiredError) {
    status = 401;
    message = 'Token expired';
  } else if (err instanceof JsonWebTokenError) {
    status = 401;
    message = 'Invalid token';
  } else if (err instanceof MongooseError.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err instanceof MongooseError.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
  } else if (err?.code === 11000) {
    status = 409;
    message = 'Duplicate value: resource already exists';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  }

  if (status === 500) console.error(err);

  res.status(status).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
    ...(env.nodeEnv === 'development' && status === 500 ? { stack: err?.stack } : {}),
  });
};
