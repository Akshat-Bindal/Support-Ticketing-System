import { AppEvent, EventPayload, eventBus } from './eventBus';
import { ActivityLog } from '../models/ActivityLog';
import { Notification } from '../models/Notification';
import { User } from '../models/User';

type Action =
  | 'TICKET_CREATED'
  | 'TICKET_UPDATED'
  | 'STATUS_CHANGED'
  | 'COMMENT_ADDED'
  | 'TICKET_RESOLVED'
  | 'TICKET_DELETED';

const ACTION_BY_EVENT: Record<AppEvent, Action> = {
  [AppEvent.TicketCreated]: 'TICKET_CREATED',
  [AppEvent.TicketUpdated]: 'TICKET_UPDATED',
  [AppEvent.StatusChanged]: 'STATUS_CHANGED',
  [AppEvent.CommentAdded]: 'COMMENT_ADDED',
  [AppEvent.TicketResolved]: 'TICKET_RESOLVED',
  [AppEvent.TicketDeleted]: 'TICKET_DELETED',
};

// Listener failures must never crash the request or the process.
const safe =
  (name: string, fn: (p: EventPayload) => Promise<void>) =>
  (payload: EventPayload) => {
    fn(payload).catch((err) => console.error(`[event:${name}] listener failed:`, err));
  };

const notify = async (userIds: string[], p: EventPayload, type: string, message: string) => {
  const targets = userIds.filter((id) => id !== p.actorId); // don't notify the actor about their own action
  if (!targets.length) return;
  await Notification.insertMany(targets.map((user) => ({ user, ticket: p.ticketId, type, message })));
  // Email stub: swap this log for nodemailer/SendGrid to enable email notifications
  console.log(`[notify] ${type} -> ${targets.length} user(s): ${message}`);
};

const adminIds = async (): Promise<string[]> =>
  (await User.find({ role: 'admin' }).select('_id')).map((u) => u.id as string);

export const registerListeners = (): void => {
  // Action 1: activity log for every event
  (Object.keys(ACTION_BY_EVENT) as AppEvent[]).forEach((event) => {
    eventBus.on(
      event,
      safe(`${event}:log`, async (p) => {
        await ActivityLog.create({
          ticket: p.ticketId,
          actor: p.actorId,
          actorRole: p.actorRole,
          action: ACTION_BY_EVENT[event],
          meta: p.meta,
        });
      })
    );
  });

  // Action 2: notifications
  eventBus.on(
    AppEvent.TicketCreated,
    safe('created:notify', async (p) => {
      await notify(await adminIds(), p, 'TICKET_CREATED', `New ticket: "${p.ticketTitle}"`);
    })
  );

  eventBus.on(
    AppEvent.StatusChanged,
    safe('status:notify', async (p) => {
      await notify(
        [p.ticketOwnerId],
        p,
        'STATUS_CHANGED',
        `Status of "${p.ticketTitle}" changed to ${String(p.meta?.to)}`
      );
    })
  );

  eventBus.on(
    AppEvent.TicketResolved,
    safe('resolved:notify', async (p) => {
      await notify([p.ticketOwnerId], p, 'TICKET_RESOLVED', `Your ticket "${p.ticketTitle}" was resolved`);
    })
  );

  eventBus.on(
    AppEvent.TicketUpdated,
    safe('updated:notify', async (p) => {
      if (p.actorRole === 'admin') {
        await notify([p.ticketOwnerId], p, 'TICKET_UPDATED', `Your ticket "${p.ticketTitle}" was updated by support`);
      }
    })
  );

  eventBus.on(
    AppEvent.CommentAdded,
    safe('comment:notify', async (p) => {
      const targets = p.actorRole === 'admin' ? [p.ticketOwnerId] : await adminIds();
      await notify(targets, p, 'COMMENT_ADDED', `${p.actorName} commented on "${p.ticketTitle}"`);
    })
  );
};
