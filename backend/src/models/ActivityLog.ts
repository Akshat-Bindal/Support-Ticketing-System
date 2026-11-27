import { Schema, model } from 'mongoose';

export const ACTIONS = [
  'TICKET_CREATED',
  'TICKET_UPDATED',
  'STATUS_CHANGED',
  'COMMENT_ADDED',
  'TICKET_RESOLVED',
  'TICKET_DELETED',
] as const;

const activityLogSchema = new Schema(
  {
    ticket: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actorRole: { type: String, enum: ['user', 'admin'], required: true },
    action: { type: String, enum: ACTIONS, required: true },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const ActivityLog = model('ActivityLog', activityLogSchema);
