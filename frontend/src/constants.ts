import { Category, Priority, Status } from './types';

export const STATUSES: Status[] = ['open', 'in_progress', 'resolved', 'closed'];
export const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];
export const CATEGORIES: Category[] = ['bug', 'billing', 'feature_request', 'account', 'other'];

export const pretty = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
export const fmt = (d: string) => new Date(d).toLocaleString();
