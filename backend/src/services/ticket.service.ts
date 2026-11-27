import { HydratedDocument, Types } from 'mongoose';
import { Ticket, ITicket, Priority, Status } from '../models/Ticket';
import { Comment } from '../models/Comment';
import { ActivityLog } from '../models/ActivityLog';
import { ApiError } from '../utils/ApiError';
import { AuthUser } from '../types/express';
import { AppEvent, EventPayload, eventBus } from '../events/eventBus';
import { ListTicketsQuery } from '../validators/schemas';

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export type TicketDoc = HydratedDocument<ITicket>;

const payloadFor = (ticket: TicketDoc, actor: AuthUser, meta?: Record<string, unknown>): EventPayload => ({
  ticketId: ticket.id,
  ticketTitle: ticket.title,
  ticketOwnerId: ticket.createdBy.toString(),
  actorId: actor.id,
  actorName: actor.name,
  actorRole: actor.role,
  meta,
});

/** Loads a ticket and enforces access: owners and admins only. Others get 404 so ticket ids can't be probed. */
export const getAccessibleTicket = async (actor: AuthUser, id: string): Promise<TicketDoc> => {
  const ticket = await Ticket.findById(id);
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  if (actor.role !== 'admin' && ticket.createdBy.toString() !== actor.id) throw new ApiError(404, 'Ticket not found');
  return ticket;
};

export const createTicket = async (
  actor: AuthUser,
  data: { title: string; description: string; category: any; priority: any }
) => {
  const ticket = await Ticket.create({ ...data, createdBy: actor.id });
  eventBus.publish(AppEvent.TicketCreated, payloadFor(ticket, actor, { category: ticket.category, priority: ticket.priority }));
  return ticket;
};

export const listTickets = async (actor: AuthUser, q: ListTicketsQuery) => {
  const filter: Record<string, any> = {};
  if (actor.role !== 'admin') filter.createdBy = new Types.ObjectId(actor.id); // users only ever see their own
  if (q.status) filter.status = q.status;
  if (q.priority) filter.priority = q.priority;
  if (q.category) filter.category = q.category;
  if (q.search) {
    const re = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: re }, { description: re }];
  }

  const [data, total] = await Promise.all([
    Ticket.find(filter)
      .populate('createdBy', 'name email')
      .sort({ [q.sortBy]: q.order === 'asc' ? 1 : -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Ticket.countDocuments(filter),
  ]);

  return { data, pagination: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } };
};

export const getTicket = async (actor: AuthUser, id: string) => {
  const ticket = await getAccessibleTicket(actor, id);
  return ticket.populate('createdBy', 'name email');
};

export const updateTicket = async (actor: AuthUser, id: string, data: Record<string, any>) => {
  const ticket = await getAccessibleTicket(actor, id);
  if (ticket.createdBy.toString() !== actor.id) throw new ApiError(403, 'Admins manage tickets via status/priority endpoints');
  if (ticket.status !== 'open') throw new ApiError(409, 'Only open tickets can be edited');

  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const [key, value] of Object.entries(data)) {
    const current = (ticket as any)[key];
    if (current !== value) {
      changes[key] = { from: current, to: value };
      (ticket as any)[key] = value;
    }
  }
  if (Object.keys(changes).length) {
    await ticket.save();
    eventBus.publish(AppEvent.TicketUpdated, payloadFor(ticket, actor, { changes }));
  }
  return ticket;
};

export const deleteTicket = async (actor: AuthUser, id: string) => {
  const ticket = await getAccessibleTicket(actor, id);
  if (actor.role !== 'admin' && ticket.status !== 'open') throw new ApiError(409, 'Only open tickets can be deleted');

  await Promise.all([ticket.deleteOne(), Comment.deleteMany({ ticket: ticket._id })]);
  eventBus.publish(AppEvent.TicketDeleted, payloadFor(ticket, actor)); // activity log is kept as an audit trail
};

export const changeStatus = async (actor: AuthUser, id: string, status: Status) => {
  const ticket = await getAccessibleTicket(actor, id);
  const from = ticket.status;
  if (from === status) throw new ApiError(409, `Ticket is already ${status}`);

  ticket.status = status;
  ticket.resolvedAt = status === 'resolved' ? new Date() : undefined;
  await ticket.save();

  eventBus.publish(AppEvent.StatusChanged, payloadFor(ticket, actor, { from, to: status }));
  if (status === 'resolved') eventBus.publish(AppEvent.TicketResolved, payloadFor(ticket, actor, { from }));
  return ticket;
};

export const changePriority = async (actor: AuthUser, id: string, priority: Priority) => {
  const ticket = await getAccessibleTicket(actor, id);
  const from = ticket.priority;
  if (from === priority) throw new ApiError(409, `Priority is already ${priority}`);

  ticket.priority = priority;
  await ticket.save();
  eventBus.publish(AppEvent.TicketUpdated, payloadFor(ticket, actor, { changes: { priority: { from, to: priority } } }));
  return ticket;
};

export const getActivity = async (actor: AuthUser, id: string) => {
  const ticket = await getAccessibleTicket(actor, id);
  return ActivityLog.find({ ticket: ticket._id }).populate('actor', 'name role').sort({ createdAt: -1 });
};
