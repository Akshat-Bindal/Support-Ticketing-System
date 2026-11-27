import { EventEmitter } from 'events';
import { Role } from '../models/User';

export enum AppEvent {
  TicketCreated = 'ticket.created',
  TicketUpdated = 'ticket.updated',
  StatusChanged = 'ticket.statusChanged',
  CommentAdded = 'comment.added',
  TicketResolved = 'ticket.resolved',
  TicketDeleted = 'ticket.deleted',
}

export interface EventPayload {
  ticketId: string;
  ticketTitle: string;
  ticketOwnerId: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  meta?: Record<string, unknown>;
}

class EventBus extends EventEmitter {
  publish(event: AppEvent, payload: EventPayload): void {
    this.emit(event, payload);
  }
}

// single shared instance for the whole app
export const eventBus = new EventBus();
