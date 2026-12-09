export type Role = 'USER' | 'SUPER_ADMIN';
export type Status = 'OPEN' | 'IN_PROGRESS' | 'DONE';

export interface Todo {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: Status;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  profiles?: { email: string } | null;
}
export interface TodoImage { id: string; todo_id: string; path: string; created_at: string; url?: string | null }
export interface Comment {
  id: string; todo_id: string; user_id: string; body: string; created_at: string;
  profiles?: { email: string } | null;
}
export interface AdminUser { id: string; email: string; role: Role; created_at: string; todo_count: number }

export const STATUS_COLORS: Record<Status, string> = { OPEN: '#8e8e93', IN_PROGRESS: '#0a84ff', DONE: '#30b158' };
export const STATUS_LABELS: Record<Status, string> = { OPEN: 'Open', IN_PROGRESS: 'In progress', DONE: 'Done' };
