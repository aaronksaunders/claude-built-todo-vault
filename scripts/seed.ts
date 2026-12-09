/* Seeds 1 SUPER_ADMIN + 2 users with todos, comments and images. Idempotent-ish: skips existing users.
   Usage: npm run seed   (needs EXPO_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env) */
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!url || !key) { console.error('Missing EXPO_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY'); process.exit(1); }
const admin = createClient(url, key, { auth: { persistSession: false } });

export const SEED_PASSWORD = 'Passw0rd!seed';
const USERS = [
  { email: 'admin@example.com', role: 'SUPER_ADMIN' },
  { email: 'alice@example.com', role: 'USER' },
  { email: 'bob@example.com', role: 'USER' },
] as const;
const TITLES = ['Buy groceries', 'Book dentist', 'Finish report', 'Call mom', 'Fix bike tire'];
const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE'] as const;
// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function ensureUser(email: string) {
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const found = list?.users.find((u) => u.email === email);
  if (found) return found.id;
  const { data, error } = await admin.auth.admin.createUser({ email, password: SEED_PASSWORD, email_confirm: true });
  if (error) throw error;
  return data.user.id;
}

async function main() {
  const ids: Record<string, string> = {};
  for (const u of USERS) {
    ids[u.email] = await ensureUser(u.email);
    const { error } = await admin.from('profiles').update({ role: u.role }).eq('id', ids[u.email]);
    if (error) throw error;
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
  console.log(`Done. Log in with any seeded email and password "${SEED_PASSWORD}".`);
}
main().catch((e) => { console.error(e); process.exit(1); });
