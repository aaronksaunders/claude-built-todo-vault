-- Security hardening from the review. Safe to run on a project that already has 0001.

-- 1. todo_images.path must live under the todo owner's own folder: <uid>/<todo id>/...
--    (stops a user pointing a row at someone else's file, which an admin delete could then remove)
delete from public.todo_images
 where path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[^/]+$'
    or split_part(path, '/', 1) <> (select user_id::text from public.todos t where t.id = todo_id)
    or split_part(path, '/', 2) <> todo_id::text;

alter table public.todo_images
  add constraint todo_images_path_unique unique (path),
  add constraint todo_images_path_shape
    check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[^/]+$' and path !~ '\.\.');

drop policy if exists images_insert on public.todo_images;
create policy images_insert on public.todo_images for insert
  with check (
    public.owns_todo(todo_id)
    and split_part(path, '/', 1) = auth.uid()::text
    and split_part(path, '/', 2) = todo_id::text
  );

-- 2. Lock down function execution. Policies only need is_super_admin / owns_todo for signed-in users.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.owns_todo(uuid) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
-- handle_new_user / touch_updated_at only run as triggers; no role needs EXECUTE.

alter function public.touch_updated_at() set search_path = '';

-- 3. Keep profiles.email in step with auth.users and make signup tolerant of users without an email.
alter table public.profiles alter column email drop not null;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end $$;

create or replace function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;
revoke execute on function public.sync_profile_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

-- 4. Remove storage objects when their todo_images row goes away (cascades from todo / user deletes included).
create or replace function public.delete_image_object() returns trigger
language plpgsql security definer set search_path = public, storage as $$
begin
  delete from storage.objects where bucket_id = 'todo-images' and name = old.path;
  return old;
end $$;
revoke execute on function public.delete_image_object() from public, anon, authenticated;

drop trigger if exists todo_images_delete_object on public.todo_images;
create trigger todo_images_delete_object after delete on public.todo_images
  for each row execute function public.delete_image_object();
