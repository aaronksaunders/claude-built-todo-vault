# Todo Vault

Cross-platform (iOS + Android) to-do app built with **Expo (React Native, TypeScript, expo-router)** and **Supabase** (Auth, Postgres + RLS, private Storage).
Users sign in and see only their own todos (with images and comments). A `SUPER_ADMIN` can view and delete everything.

## Setup
1. Create a project at [supabase.com](https://supabase.com).
2. Run `supabase/migrations/0001_init.sql` in the SQL editor (or `supabase db push`). It creates the tables, RLS policies, the private `todo-images` bucket and its storage policies.
3. `cp .env.example .env` and fill in the URL, anon key and (for seeding/tests only) the service-role key.
4. `npm install`
5. `npm run seed` — creates `admin@example.com` (SUPER_ADMIN), `alice@example.com` (5 todos) and `bob@example.com` (3 todos). Password for all: `Passw0rd!seed`.
6. `npm run dev`, then press `i` / `a`, or scan the QR with Expo Go.

In Supabase → Auth → Providers → Email, turn off "Confirm email" for easier local testing, and add `todovault://` to Auth → URL Configuration → Redirect URLs so password-reset links return to the app.

## Scripts
| Script | What it does |
| --- | --- |
| `npm run dev` | Start Expo |
| `npm run seed` | Seed admin + 2 users with todos, comments, images |
| `npm test` | Unit tests (validation). RLS/CRUD integration tests run too if `.env` is set and the project is seeded |
| `npm run typecheck` | `tsc --noEmit` |

## Security model
- RLS on every table: users access only rows where `user_id = auth.uid()`; `SUPER_ADMIN` (via `is_super_admin()`) can read everything and delete anything. Nobody can edit another user's data, and there is no client write path to `profiles.role`.
- Images live in a private bucket at `<user id>/<todo id>/<file>`; storage policies allow owner or admin only, and the app displays them via short-lived signed URLs. The bucket enforces JPG/PNG/WebP and 5 MB.
- The client whitelists fields on writes, strips HTML from text, and validates inputs (`src/lib/validation.ts`). DB check constraints back this up.
- The service-role key is only used by `scripts/seed.ts` — never put it in an `EXPO_PUBLIC_*` variable.
- Promote an admin with SQL: `update profiles set role = 'SUPER_ADMIN' where email = '...';`

## Features
Todo CRUD, status and due date, multi-image upload (resized to 1600px JPEG) with full-screen viewer, comments (owner/admin delete), search + status filter + sort, infinite scroll (20/page), pull to refresh, optimistic status/edit updates, status colors, 24h-before-due local notifications, admin tab (users with todo counts, global todos filtered by user/status).
