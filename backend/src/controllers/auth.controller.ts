import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';

export const register = async (req: Request, res: Response) => {
  const { user, token } = await authService.register(req.body);
  res.status(201).json({ success: true, data: { user, token } });
};

export const login = async (req: Request, res: Response) => {
  const { user, token } = await authService.login(req.body);
  res.json({ success: true, data: { user, token } });
};

export const me = async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: user });
};
