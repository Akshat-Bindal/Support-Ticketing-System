import { Router } from 'express';
import * as c from '../controllers/misc.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler as h } from '../utils/asyncHandler';
import { idParam } from '../validators/schemas';

export const adminRouter = Router();
adminRouter.get('/stats', authenticate, authorize('admin'), h(c.stats));

export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get('/', h(c.listNotifications));
notificationRouter.patch('/:id/read', validate({ params: idParam }), h(c.markRead));
