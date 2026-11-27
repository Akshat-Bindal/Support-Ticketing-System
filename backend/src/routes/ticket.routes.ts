import { Router } from 'express';
import * as c from '../controllers/ticket.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler as h } from '../utils/asyncHandler';
import {
  commentSchema,
  createTicketSchema,
  idParam,
  listTicketsQuery,
  prioritySchema,
  statusSchema,
  updateTicketSchema,
} from '../validators/schemas';

const router = Router();
router.use(authenticate);

router.post('/', validate({ body: createTicketSchema }), h(c.create));
router.get('/', validate({ query: listTicketsQuery }), h(c.list));
router.get('/:id', validate({ params: idParam }), h(c.get));
router.put('/:id', validate({ params: idParam, body: updateTicketSchema }), h(c.update));
router.delete('/:id', validate({ params: idParam }), h(c.remove));

// admin only
router.patch('/:id/status', authorize('admin'), validate({ params: idParam, body: statusSchema }), h(c.updateStatus));
router.patch('/:id/priority', authorize('admin'), validate({ params: idParam, body: prioritySchema }), h(c.updatePriority));

// comments + activity
router.get('/:id/comments', validate({ params: idParam }), h(c.listComments));
router.post('/:id/comments', validate({ params: idParam, body: commentSchema }), h(c.addComment));
router.get('/:id/activity', validate({ params: idParam }), h(c.activity));

export default router;
