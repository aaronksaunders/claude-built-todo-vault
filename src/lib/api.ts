import { decode } from 'base64-arraybuffer';
import * as ImageManipulator from 'expo-image-manipulator';
import { supabase } from './supabase';
import type { AdminUser, Comment, Status, Todo, TodoImage } from './types';
import { extForMime, sanitizeText, validateImage, validateTodoInput } from './validation';

export const PAGE_SIZE = 20;
const BUCKET = 'todo-images';

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export interface TodoFilters {
  search?: string; status?: Status | 'ALL'; dueBefore?: string; dueAfter?: string;
  userId?: string; sort?: 'due_date' | 'updated_at'; page?: number;
}

/** Lists todos. RLS scopes to own todos for USER; pass `all` for the admin view. */
export async function listTodos(f: TodoFilters = {}, all = false): Promise<Todo[]> {
  const page = f.page ?? 0;
  let q = supabase.from('todos').select(all ? '*, profiles(email)' : '*');
  if (!all) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) q = q.eq('user_id', user.id);
  }
  if (f.search?.trim()) q = q.ilike('title', `%${f.search.trim().replace(/[%_]/g, '')}%`);
  if (f.status && f.status !== 'ALL') q = q.eq('status', f.status);
  if (f.userId) q = q.eq('user_id', f.userId);
  if (f.dueAfter) q = q.gte('due_date', f.dueAfter);
  if (f.dueBefore) q = q.lte('due_date', f.dueBefore);
  q = f.sort === 'due_date'
    ? q.order('due_date', { ascending: true, nullsFirst: false })
    : q.order('updated_at', { ascending: false });
  q = q.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  return check(await q) as unknown as Todo[];
}

export async function getTodo(id: string): Promise<Todo> {
  return check(await supabase.from('todos').select('*').eq('id', id).single()) as Todo;
}

export async function createTodo(input: { title: string; description?: string; status?: Status; due_date?: string | null }) {
  const err = validateTodoInput(input.title, input.description);
  if (err) throw new Error(err);
  return check(await supabase.from('todos').insert({
    title: sanitizeText(input.title),
    description: input.description ? sanitizeText(input.description) : null,
    status: input.status ?? 'OPEN',
    due_date: input.due_date ?? null,
  }).select().single()) as Todo;
}

export async function updateTodo(id: string, patch: Partial<Pick<Todo, 'title' | 'description' | 'status' | 'due_date'>>) {
  const clean: Record<string, unknown> = {}; // whitelist fields (no over-posting)
  if (patch.title !== undefined) {
    const err = validateTodoInput(patch.title); if (err) throw new Error(err);
    clean.title = sanitizeText(patch.title);
  }
  if (patch.description !== undefined) clean.description = patch.description ? sanitizeText(patch.description) : null;
  if (patch.status !== undefined) clean.status = patch.status;
  if (patch.due_date !== undefined) clean.due_date = patch.due_date;
  return check(await supabase.from('todos').update(clean).eq('id', id).select().single()) as Todo;
}

export async function deleteTodo(id: string) {
  // Remove stored files first (DB rows cascade).
  const imgs = await listImages(id);
  if (imgs.length) await supabase.storage.from(BUCKET).remove(imgs.map((i) => i.path));
  check(await supabase.from('todos').delete().eq('id', id));
}

// Images ----------------------------------------------------------------
export async function listImages(todoId: string): Promise<TodoImage[]> {
  const rows = check(await supabase.from('todo_images').select('*').eq('todo_id', todoId).order('created_at')) as TodoImage[];
  if (!rows.length) return rows;
  const signed = check(await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), 3600));
  return rows.map((r, i) => ({ ...r, url: signed?.[i]?.signedUrl }));
}

export async function uploadImage(todoId: string, ownerId: string, asset: { uri: string; mimeType?: string | null; fileSize?: number | null }) {
  const err = validateImage(asset.mimeType ?? 'image/jpeg', asset.fileSize);
  if (err) throw new Error(err);
  // Resize + compress, which also normalises HEIC and keeps us under the size cap.
  const out = await ImageManipulator.manipulateAsync(asset.uri, [{ resize: { width: 1600 } }], {
    compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true,
  });
  const mime = 'image/jpeg';
  const path = `${ownerId}/${todoId}/${Date.now()}.${extForMime(mime)}`;
  const up = await supabase.storage.from(BUCKET).upload(path, decode(out.base64 ?? ''), { contentType: mime });
  if (up.error) throw new Error(up.error.message);
  const ins = await supabase.from('todo_images').insert({ todo_id: todoId, path }).select().single();
  if (ins.error) { await supabase.storage.from(BUCKET).remove([path]); throw new Error(ins.error.message); }
}

export async function deleteImage(img: TodoImage) {
  check(await supabase.from('todo_images').delete().eq('id', img.id));
  await supabase.storage.from(BUCKET).remove([img.path]);
}

// Comments --------------------------------------------------------------
export async function listComments(todoId: string): Promise<Comment[]> {
  return check(await supabase.from('comments').select('*, profiles(email)').eq('todo_id', todoId).order('created_at')) as unknown as Comment[];
}
export async function addComment(todoId: string, body: string) {
  const clean = sanitizeText(body);
  if (!clean) throw new Error('Comment cannot be empty');
  if (clean.length > 2000) throw new Error('Comment is too long');
  check(await supabase.from('comments').insert({ todo_id: todoId, body: clean }));
}
export async function deleteComment(id: string) { check(await supabase.from('comments').delete().eq('id', id)); }

// Admin -----------------------------------------------------------------
export async function adminListUsers(): Promise<AdminUser[]> {
  return check(await supabase.rpc('admin_list_users')) as AdminUser[];
}
