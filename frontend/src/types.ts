export type Role = 'user' | 'admin';
export type Status = 'open' | 'in_progress' | 'resolved' | 'closed';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type Category = 'bug' | 'billing' | 'feature_request' | 'account' | 'other';

export interface User { _id: string; name: string; email: string; role: Role }
export interface Owner { _id: string; name: string; email: string }

export interface Ticket {
  _id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  createdBy: Owner | string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  author: { _id: string; name: string; role: Role };
  authorRole: Role;
  message: string;
  createdAt: string;
}

export interface Activity {
  _id: string;
  actor: { _id: string; name: string; role: Role } | null;
  actorRole: Role;
  action: string;
  meta?: any;
  createdAt: string;
}

export interface AppNotification { _id: string; ticket: string; type: string; message: string; read: boolean; createdAt: string }
export interface Pagination { page: number; limit: number; total: number; totalPages: number }
export interface Stats {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
}
