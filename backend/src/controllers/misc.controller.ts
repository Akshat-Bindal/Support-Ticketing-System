import { Request, Response } from 'express';
import { getStats } from '../services/stats.service';
import { Notification } from '../models/Notification';
import { ApiError } from '../utils/ApiError';

export const stats = async (_req: Request, res: Response) => {
  res.json({ success: true, data: await getStats() });
};

export const listNotifications = async (req: Request, res: Response) => {
  const data = await Notification.find({ user: req.user!.id }).sort({ createdAt: -1 }).limit(50);
  const unread = data.filter((n) => !n.read).length;
  res.json({ success: true, unread, data });
};

export const markRead = async (req: Request, res: Response) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user!.id }, { read: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, data: n });
};
