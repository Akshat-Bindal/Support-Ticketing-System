import { Comment } from '../models/Comment';
import { AuthUser } from '../types/express';
import { AppEvent, eventBus } from '../events/eventBus';
import { getAccessibleTicket } from './ticket.service';

export const addComment = async (actor: AuthUser, ticketId: string, message: string) => {
  const ticket = await getAccessibleTicket(actor, ticketId);
  const comment = await Comment.create({ ticket: ticket._id, author: actor.id, authorRole: actor.role, message });

  eventBus.publish(AppEvent.CommentAdded, {
    ticketId: ticket.id,
    ticketTitle: ticket.title,
    ticketOwnerId: ticket.createdBy.toString(),
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    meta: { commentId: comment.id },
  });

  return comment.populate('author', 'name role');
};

export const listComments = async (actor: AuthUser, ticketId: string) => {
  const ticket = await getAccessibleTicket(actor, ticketId);
  return Comment.find({ ticket: ticket._id }).populate('author', 'name role').sort({ createdAt: 1 });
};
