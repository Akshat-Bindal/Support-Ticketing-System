import { NextFunction, Request, Response } from 'express';
import { User, Role } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { verifyToken } from '../utils/jwt';
import { asyncHandler } from '../utils/asyncHandler';

export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new ApiError(401, 'Authentication required');

  const payload = verifyToken(header.split(' ')[1]); // throws on invalid/expired token
  const user = await User.findById(payload.sub).select('name role');
  if (!user) throw new ApiError(401, 'User no longer exists');

  req.user = { id: user.id, name: user.name, role: user.role as Role };
  next();
});

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new ApiError(401, 'Authentication required'));
    if (!roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission to perform this action'));
    next();
  };
