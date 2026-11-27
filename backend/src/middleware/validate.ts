import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodTypeAny } from 'zod';
import { ApiError } from '../utils/ApiError';

interface Schemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

// Express 5 makes req.query a read-only getter, so we redefine the property instead of assigning to it.
// This works on both Express 4 and 5.
const override = (req: Request, key: 'params' | 'query' | 'body', value: unknown) => {
  Object.defineProperty(req, key, { value, writable: true, configurable: true, enumerable: true });
};

export const validate =
  (schemas: Schemas) => (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.params) override(req, 'params', schemas.params.parse(req.params));
      if (schemas.query) override(req, 'query', schemas.query.parse(req.query));
      if (schemas.body) override(req, 'body', schemas.body.parse(req.body));
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(new ApiError(400, 'Validation failed', err.flatten().fieldErrors));
      }
      next(err);
    }
  };
