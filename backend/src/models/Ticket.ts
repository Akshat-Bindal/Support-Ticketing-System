import { Schema, model, InferSchemaType } from 'mongoose';

export const CATEGORIES = ['bug', 'billing', 'feature_request', 'account', 'other'] as const;
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

const ticketSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: STATUSES, default: 'open' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });

export type ITicket = InferSchemaType<typeof ticketSchema>;
export const Ticket = model('Ticket', ticketSchema);
