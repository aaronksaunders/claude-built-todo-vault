/* Seeds 1 SUPER_ADMIN + 2 users with todos, comments and images.
   Safe-by-default:
     - refuses to run unless ALLOW_SEED=1 (this writes admin accounts into the target project)
     - passwords come from SEED_PASSWORD, or are generated and printed once
     - only promotes accounts THIS script created (never an account that already existed)
   Usage: ALLOW_SEED=1 npm run seed   (needs EXPO_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env) */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!url || !key) { console.error('Missing EXPO_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY'); process.exit(1); }
if (process.env.ALLOW_SEED !== '1') {
  console.error(`Refusing to seed ${new URL(url).host}: this creates a SUPER_ADMIN account.\nUse a throwaway project and re-run with ALLOW_SEED=1.`);
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });

const generated = !process.env.SEED_PASSWORD;
const SEED_PASSWORD = process.env.SEED_PASSWORD ?? randomBytes(18).toString('base64url');
const USERS = [
  { email: process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com', role: 'SUPER_ADMIN' },
  { email: 'alice@example.com', role: 'USER' },
  { email: 'bob@example.com', role: 'USER' },
] as const;
const TITLES = ['Buy groceries', 'Book dentist', 'Finish report', 'Call mom', 'Fix bike tire'];
const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE'] as const;
// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function ensureUser(email: string): Promise<{ id: string; created: boolean }> {
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const found = list?.users.find((u) => u.email === email);
  if (found) return { id: found.id, created: false };
  const { data, error } = await admin.auth.admin.createUser({ email, password: SEED_PASSWORD, email_confirm: true });
  if (error) throw error;
  return { id: data.user.id, created: true };
}

async function main() {
  const ids: Record<string, string> = {};
  for (const u of USERS) {
    const { id, created } = await ensureUser(u.email);
    ids[u.email] = id;
    if (u.role === 'SUPER_ADMIN') {
      if (created) {
        const { error } = await admin.from('profiles').update({ role: u.role }).eq('id', id);
        if (error) throw error;
      } else {
        // Never promote an account that already existed: it may belong to someone else.
        const { data } = await admin.from('profiles').select('role').eq('id', id).single();
        if (data?.role !== 'SUPER_ADMIN') {
          console.warn(`${u.email} already exists and is not an admin; NOT promoting it. Promote by id in SQL if it is yours.`);
        }
      }
    }
  }
  for (const email of ['alice@example.com', 'bob@example.com']) {
    const uid = ids[email];
    const { count } = await admin.from('todos').select('*', { count: 'exact', head: true }).eq('user_id', uid);
    if (count) { console.log(`${email} already seeded`); continue; }
    const n = email.startsWith('alice') ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const { data: todo, error } = await admin.from('todos').insert({
        user_id: uid, title: `${TITLES[i]} (${email.split('@')[0]})`, description: 'Seeded todo',
        status: STATUSES[i % 3], due_date: new Date(Date.now() + (i - 1) * 86400000 * 2).toISOString(),
      }).select().single();
      if (error) throw error;
      await admin.from('comments').insert({ todo_id: todo.id, user_id: uid, body: 'First comment on this todo.' });
      if (i < 2) {
        const path = `${uid}/${todo.id}/seed.png`;
        await admin.storage.from('todo-images').upload(path, PNG, { contentType: 'image/png', upsert: true });
        await admin.from('todo_images').insert({ todo_id: todo.id, path });
      }
    }
    console.log(`seeded ${email}`);
  }
  console.log(generated
    ? `Done. Generated password for newly created users (shown once): ${SEED_PASSWORD}\nSet SEED_PASSWORD in .env to reuse it for the tests and e2e.`
    : 'Done. Newly created users use SEED_PASSWORD from your environment.');
}
main().catch((e) => { console.error(e); process.exit(1); });
