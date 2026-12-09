/** Integration tests against a real Supabase project that has been migrated + seeded.
 *  Skipped automatically when env vars are missing. Run: npm run seed && npm test */
import 'dotenv/config';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const PW = process.env.SEED_PASSWORD ?? '';
const enabled = !!url && !!anon && !url.includes('YOUR-PROJECT') && !!process.env.SUPABASE_SERVICE_ROLE_KEY && !!PW;
const d = enabled ? describe : describe.skip;

// Loaded lazily: supabase-js ships ESM, so a skipped run never needs to import it.
const mk = () => (require('@supabase/supabase-js') as typeof import('@supabase/supabase-js')).createClient;

async function login(email: string): Promise<SupabaseClient> {
  const c = mk()(url!, anon!, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password: PW });
  if (error) throw error;
  return c;
}

d('auth, RLS and CRUD', () => {
  let alice: SupabaseClient, bob: SupabaseClient, admin: SupabaseClient;
  beforeAll(async () => { [alice, bob, admin] = await Promise.all([login('alice@example.com'), login('bob@example.com'), login('admin@example.com')]); });

  it('rejects unauthenticated reads', async () => {
    const anonClient = mk()(url!, anon!, { auth: { persistSession: false } });
    const { data } = await anonClient.from('todos').select('*');
    expect(data ?? []).toHaveLength(0);
  });
  it('users only see their own todos', async () => {
    const { data } = await alice.from('todos').select('user_id');
    const me = (await alice.auth.getUser()).data.user!.id;
    expect(data!.length).toBeGreaterThan(0);
    expect(data!.every((r) => r.user_id === me)).toBe(true);
  });
  it('users cannot modify or delete others’ todos', async () => {
    const { data: bobTodos } = await bob.from('todos').select('id');
    const target = bobTodos![0].id;
    await alice.from('todos').update({ title: 'hacked' }).eq('id', target);
    await alice.from('todos').delete().eq('id', target);
    const { data } = await bob.from('todos').select('title').eq('id', target).single();
    expect(data!.title).not.toBe('hacked');
  });
  it('users cannot promote themselves', async () => {
    const me = (await alice.auth.getUser()).data.user!.id;
    await alice.from('profiles').update({ role: 'SUPER_ADMIN' }).eq('id', me);
    const { data } = await alice.from('profiles').select('role').eq('id', me).single();
    expect(data!.role).toBe('USER');
  });
  it('user CRUD works on own data', async () => {
    const { data: t, error } = await alice.from('todos').insert({ title: 'rls-test' }).select().single();
    expect(error).toBeNull();
    const { error: ce } = await alice.from('comments').insert({ todo_id: t!.id, body: 'hi' });
    expect(ce).toBeNull();
    const { error: ue } = await alice.from('todos').update({ status: 'DONE' }).eq('id', t!.id);
    expect(ue).toBeNull();
    await alice.from('todos').delete().eq('id', t!.id);
  });
  it('super admin sees all users’ todos and can list users', async () => {
    const { data } = await admin.from('todos').select('user_id');
    expect(new Set(data!.map((r) => r.user_id)).size).toBeGreaterThanOrEqual(2);
    const { data: users } = await admin.rpc('admin_list_users');
    expect(users!.length).toBeGreaterThanOrEqual(3);
    const { data: denied } = await alice.rpc('admin_list_users');
    expect(denied ?? []).toHaveLength(0);
  });
  it('storage: other users cannot read private images', async () => {
    const { data: imgs } = await bob.from('todo_images').select('path').limit(1);
    const { data, error } = await alice.storage.from('todo-images').createSignedUrl(imgs![0].path, 60);
    expect(data?.signedUrl ?? null).toBeNull();
    expect(error).not.toBeNull();
  });
});
