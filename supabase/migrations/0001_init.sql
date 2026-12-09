-- Schema, RLS and storage policies for the To-Do app.

create type user_role as enum ('USER', 'SUPER_ADMIN');
create type todo_status as enum ('OPEN', 'IN_PROGRESS', 'DONE');

-- Profiles mirror auth.users (passwords live in Supabase Auth, hashed).
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role user_role not null default 'USER',
  created_at timestamptz not null default now()
);

create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 5000),
  status todo_status not null default 'OPEN',
  due_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index todos_user_idx on public.todos(user_id, updated_at desc);

create table public.todo_images (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos(id) on delete cascade,
  path text not null,            -- storage object path inside bucket "todo-images"
  created_at timestamptz not null default now()
);
create index todo_images_todo_idx on public.todo_images(todo_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index comments_todo_idx on public.comments(todo_id, created_at);

-- Helpers ---------------------------------------------------------------
create function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'SUPER_ADMIN');
$$;

create function public.owns_todo(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.todos where id = tid and user_id = auth.uid());
$$;

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger todos_touch before update on public.todos
  for each row execute function public.touch_updated_at();

-- New auth user -> profile (always USER; promote admins via SQL/seed only).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin user list with todo counts (SUPER_ADMIN only).
create function public.admin_list_users()
returns table (id uuid, email text, role user_role, created_at timestamptz, todo_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.email, p.role, p.created_at, count(t.id)
  from public.profiles p left join public.todos t on t.user_id = p.id
  where public.is_super_admin()
  group by p.id order by p.created_at;
$$;

-- RLS ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.todos enable row level security;
alter table public.todo_images enable row level security;
alter table public.comments enable row level security;

-- profiles: read own (admin: all). No update/insert/delete policies => role cannot be changed from the client.
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_super_admin());

-- todos
create policy todos_select on public.todos for select using (user_id = auth.uid() or public.is_super_admin());
create policy todos_insert on public.todos for insert with check (user_id = auth.uid());
create policy todos_update on public.todos for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy todos_delete on public.todos for delete using (user_id = auth.uid() or public.is_super_admin());

-- images
create policy images_select on public.todo_images for select using (public.owns_todo(todo_id) or public.is_super_admin());
create policy images_insert on public.todo_images for insert with check (public.owns_todo(todo_id));
create policy images_delete on public.todo_images for delete using (public.owns_todo(todo_id) or public.is_super_admin());

-- comments (owner of the todo and admins can read; authors manage their own)
create policy comments_select on public.comments for select using (public.owns_todo(todo_id) or public.is_super_admin());
create policy comments_insert on public.comments for insert with check (user_id = auth.uid() and public.owns_todo(todo_id));
create policy comments_delete on public.comments for delete using (user_id = auth.uid() or public.is_super_admin());

-- Storage: private bucket, objects stored at <owner uid>/<todo id>/<file> -------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('todo-images', 'todo-images', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "images read own or admin" on storage.objects for select
  using (bucket_id = 'todo-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_super_admin()));
create policy "images write own" on storage.objects for insert
  with check (bucket_id = 'todo-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "images delete own or admin" on storage.objects for delete
  using (bucket_id = 'todo-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_super_admin()));
