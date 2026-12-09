# Todo Vault: what happens after one prompt builds your app

A mobile to-do app (login, image uploads, comments, super-admin role) that was **built entirely by Claude Code from a single prompt**. The prompt listed options (Expo or Flutter, Supabase or Firebase) and **Claude chose Expo (React Native) and Supabase**. It was then reviewed for security and covered with end-to-end tests. This repo is the whole trail: the prompts, the unreviewed output, the findings, and the fixes.

- The Short: https://www.youtube.com/shorts/QvM7PKxoPhQ
- Original video (last year): https://youtu.be/gfDpr3s4syQ
- Built by [Clearly Innovative](https://www.clearlyinnovative.com)

## Branches

| Branch | What it is |
| --- | --- |
| [`build/original-prompt`](../../tree/build/original-prompt) | The app exactly as Claude generated it from the prompt below, plus the tests. Unreviewed. |
| `main` | Same code plus this README. |
| [`security/fixes`](../../tree/security/fixes) | Fixes for the findings from the security review. Compare it with `main` to see exactly what changed. |

## 1. The original prompt

The prompt is a tightened Bolt.new-style spec ([original gist](https://gist.github.com/aaronksaunders/e3388957cfa0cad50c537eac23113586)). The only message sent to Claude Code was:

> use this prompt to build a mobile app - https://gist.github.com/aaronksaunders/e3388957cfa0cad50c537eac23113586

<details><summary>Full prompt text</summary>

````markdown
boltv2-prompt.md

MY ORIGINAL PROMPT

i want to create a prompt that i can give to bolt.new to build a mobile application that is basically a todo list that i can upload images to, can leave comments on the todo items and i have to login to access my todo list, users can only view there own todos and there is a super admin that can view everything.

tighten this up so that the tool can be very successful on its own without me introducing new prompts



RESPONSE

Here’s a tight, self-contained Bolt.new prompt you can paste in to generate the app with minimal follow‑ups.

Title: Mobile To‑Do App with Image Uploads, Comments, and RBAC (User + Super Admin)

Build a cross-platform mobile app (iOS + Android) with a secure backend and database. The app is a personal to‑do manager with image uploads and threaded comments. Users must authenticate to access their own data. A Super Admin role can view and manage all users’ data.

Key Requirements


- Auth:
	- Email/password sign up + login + logout.

	- Password reset via email.

	- Roles: USER and SUPER_ADMIN.

	- Users can only see and modify their own data.

	- SUPER_ADMIN can view, filter, and manage all users and all todos.


- Data Models:
	- User: id, email (unique), password hash, role (USER|SUPER_ADMIN), createdAt.

	- Todo: id, userId (FK User), title (required), description (optional), status (OPEN|IN_PROGRESS|DONE), dueDate (optional), createdAt, updatedAt.

	- TodoImage: id, todoId (FK Todo), url, createdAt.

	- Comment: id, todoId (FK Todo), userId (FK User), body (text), createdAt.


- Permissions/Access Control:
	- USER: Full CRUD on their own todos, images, and comments only.

	- SUPER_ADMIN: Read all users, todos, images, comments; can delete any; cannot change user passwords directly.


- Features:
	- To‑Do CRUD:
		- Create, read, update, delete todos.

		- Set status and due date.


	- Images:
		- Upload multiple images per todo.

		- Preview thumbnails and tap to view full size.

		- Support delete image from a todo.


	- Comments:
		- Threaded comments under each todo (flat list is fine).

		- Show author (you can display “You” for self), timestamp, and text.


	- Lists and Filters:
		- My Todos screen with search and filters by status and due date.

		- Sort by due date and last updated.


	- Admin:
		- Admin-only screen (visible if role = SUPER_ADMIN):
			- User list with counts of their todos.

			- Global todos view with filters (by user, status, date range).

			- Ability to delete any todo, image, or comment.




- UX/UI:
	- Tabs or bottom navigation:
		- Home (My Todos)

		- Create Todo

		- Profile/Settings

		- Admin (visible only for SUPER_ADMIN)


	- Todo detail screen:
		- Title, description, status selector, due date picker.

		- Image gallery (grid of thumbnails; tap to view).

		- Comments list with add comment input.


	- Confirmations for destructive actions (delete todo, image, comment).

	- Empty states and basic error handling.


- Storage/Infra:
	- Use a production-ready auth and database solution (e.g., Supabase or Firebase).

	- Use secure object storage for images (e.g., Supabase Storage or Firebase Storage) with access rules:
		- Only owner and SUPER_ADMIN can read/write images for a todo.


	- Server-side rules/Row Level Security (if Supabase) to enforce:
		- users can only select/update/delete rows where userId = auth.uid()

		- SUPER_ADMIN bypass via role claim or dedicated policy.



- API/Backend:
	- Generate typed API client for the mobile app.

	- Implement server-side validation for all writes.

	- Endpoints or RPCs:
		- todos: list (scoped), get, create, update, delete

		- images: upload, list by todo, delete

		- comments: list by todo, create, delete (owner or SUPER_ADMIN)

		- admin: list users, list all todos with filters (SUPER_ADMIN only)



- Security:
	- Enforce auth on every request.

	- Validate file types (images only: jpg, png, webp) and max size (e.g., 5 MB).

	- Prevent over-posting (only allow whitelisted fields).

	- Sanitize comment text and description.


- Performance:
	- Paginate lists (e.g., 20 items per page) with infinite scroll.

	- Use query caching and optimistic UI updates for create/update/delete.

	- Thumbnail generation for images if supported by storage; otherwise load responsive sizes.


- Testing & Quality:
	- Seed script to create:
		- 1 SUPER_ADMIN user.

		- 2 regular users with 3–5 todos each, some with images and comments.


	- Include basic unit/integration tests for auth, RLS, and CRUD.


- Developer Experience:
	- Provide clear env setup instructions.

	- .env template with required keys.

	- Scripts:
		- dev (run app + backend)

		- test

		- seed



- Nice-to-haves (implement if trivial):
	- Push notifications for due soon (24h) todos.

	- Status color coding (OPEN gray, IN_PROGRESS blue, DONE green).

	- Pull to refresh on lists.


Acceptance Criteria


- A new user can sign up, login, and only see their own todos.

- A user can create a todo, upload images, and add comments.

- A user cannot access or mutate others’ data.

- SUPER_ADMIN can view all users and all todos and perform deletes globally.

- Image uploads are protected; direct URL access respects permissions.

- All CRUD flows show success/failure states and handle empty/loading states.

Implementation Notes (preferred but flexible)


- Tech: React Native (Expo) or Flutter; Supabase or Firebase for backend.

- Use RLS if Supabase; Firebase security rules if Firebase.

- Keep UI simple and clean; prioritize correctness and role enforcement.

Deliverables


- Working mobile app with the described features.

- Provisioned backend with security rules/RLS.

- Seeded data and test coverage for core flows.

- README with setup, env, and run instructions.
````

</details>

The prompt's implementation notes were "preferred but flexible" ("React Native (Expo) or Flutter; Supabase or Firebase"). **Claude picked Expo and Supabase**, then wrote the SQL migration (RLS and storage policies), the client, the seed script and the tests.

## 2. Follow-up prompts

Everything after the build, in order, as typed:

1. `can u use the edge browser plugin to sign me into supabase and get the project setup`: Claude opened the dashboard; I signed in myself, then it created the project, ran the migration and wrote the URL and publishable key to `.env`. I pasted the secret key myself.
2. `cant u launch it in a simulator on this device for me?`
3. `cant u write an e2e maestro test to do a build validation??`
4. `can u open a subagent and do a security audit of the solution`
5. `can u use the edge browser to access the supabase console to continue the security audit`
6. `do the security review in a clean subagent session with fable so i can see what that finds`

## 3. Security review prompts

Two read-only reviews. The second ran in a clean session on a different model and was **not told** what the first found.

**Review 1 (brief, trimmed).** Read-only audit: do not modify files, run the app or seed script, or open `.env`. Review (1) the SQL migration: every RLS policy on every table and on storage, the SECURITY DEFINER functions, the signup trigger; (2) client code for client-only authorization, filter injection, sanitisation, upload validation, token storage, password-reset deep links; (3) secrets and config: seed script, `.gitignore`, anything that could leak the service key into the bundle; (4) anything else relevant. Verify each suspected issue by reading the exact code before reporting it, and say when something is theoretical. Report prioritised findings with file:line, an exploit scenario and a specific fix, then what is fine, then what could not be verified.

**Review 2 (clean session, different model).**

> Perform an independent, READ-ONLY security review of this Expo / React Native + Supabase project. Do not modify files or run anything, and do not open `.env`. Explore the repo yourself, then review it as a skeptical security engineer: authentication and authorization, schema and RLS, storage access control, secrets, client code, input validation, dependencies and configuration. Verify each suspected issue before reporting it and say when something is theoretical or depends on configuration you cannot see. Report confirmed findings by severity with file:line, an exploit scenario and a fix; then what is sound; then what you could not verify.

I also checked the live Supabase dashboard (policies, bucket settings, auth settings, the Security Advisor) for things neither code review could see.

### Findings

No critical issues. Row-level security matched the code, and tests proved users cannot read or edit each other's data or promote themselves to admin. The private image bucket, 5 MB limit and image-type allow-list were applied as written. The secret key never reached the app bundle or the repo.

| # | Finding | Severity | Found by |
| --- | --- | --- | --- |
| 1 | Seed script creates an admin with a hardcoded password **and** promotes any existing account with the admin email (takeover with email confirmation off) | High if run on a real project | Review 2 |
| 2 | Password reset didn't work end to end and used a hijackable custom-scheme link with the implicit flow | Medium | Both |
| 3 | Session tokens stored unencrypted (AsyncStorage) though the encrypted store was installed | Medium | Both |
| 4 | `todo_images.path` not validated: a user could point a record at another user's file; an admin delete could then remove it | Medium | Both (Review 2 found the admin angle) |
| 5 | SECURITY DEFINER functions executable by the public / signed-in roles (leaked nothing, but needlessly exposed) | Low | Both + dashboard advisor |
| 6 | HTML-stripping "sanitiser" is bypassable and mangles text like `x<5 and y>3` | Low | Review 1 |
| 7 | Login errors can reveal whether an account exists | Low | Review 1 |
| 8 | Scheduled reminders and the image cache are not cleared on logout | Low | Review 2 |
| 9 | CAPTCHA and leaked-password protection off; email confirmation off for testing | Config | Dashboard check |

This was a quick review of one app, not a penetration test.

## 4. End-to-end test prompts (Maestro)

Prompt: `cant u write an e2e maestro test to do a build validation??`

Claude added test IDs to the UI and wrote three [Maestro](https://maestro.dev) flows in `.maestro/`:

- `01_auth.yaml`: bad-email validation, wrong password rejected.
- `02_todo_crud.yaml`: log in, create a todo, comment, see it in the list, delete it.
- `03_rbac.yaml`: a regular user sees only their own todos and no Admin tab; the super admin sees the Admin tab and another user's todos.

It then debugged them from failure screenshots. Things worth knowing if you write your own: Maestro may pick a stray Android emulator over the iOS simulator; a dev server started in CI mode serves stale code; iOS's "Save Password?" prompt can cover the screen; text selectors are regexes (so `(alice)` doesn't match literally) and a list card is one element, so match text anywhere in its label; `back` does nothing on iOS (swipe from the left edge); native alert buttons were easiest to tap by position.

Run them: start Metro (`npm run dev`), seed the project, then `npm run e2e`. About 2.5 minutes on the iOS simulator.

## What this branch changes (`security/fixes`)

Each fix maps to a finding in the table above.

| # | Fix |
| --- | --- |
| 1 | `scripts/seed.ts` refuses to run without `ALLOW_SEED=1`, has no hardcoded password (`SEED_PASSWORD`, or one is generated and printed once), and never promotes an account it didn't create. |
| 2 | Password reset uses the PKCE flow and a new `/reset` screen that exchanges the code and sets the new password. |
| 3 | Session tokens are encrypted: a random AES key lives in SecureStore, the ciphertext in AsyncStorage (`src/lib/secureStorage.ts`). |
| 4 | `supabase/migrations/0002_security_hardening.sql`: `todo_images.path` must be `<uid>/<todo id>/<file>` (RLS check, shape check, unique), and a trigger removes the storage object when an image row is deleted. |
| 5 | Same migration: `EXECUTE` revoked from `public`/`anon`, re-granted only where policies need it; fixed `search_path` on `touch_updated_at`. |
| 6 | The bypassable HTML-stripping "sanitiser" is gone (control characters are still removed). |
| 7 | Login and signup show generic errors. |
| 8 | Logout clears scheduled reminders and the image cache. |
| 9 | Dashboard settings (not in code): turn **Confirm email** back on, enable **CAPTCHA** and **leaked-password protection** (may need a paid plan), and keep the redirect allow-list to exact URLs. |

Also: signed image URLs now last 10 minutes, and `profiles.email` is kept in sync with `auth.users`.

**To apply to an existing project:** run `0002_security_hardening.sql` in the SQL editor (it first removes any image rows whose path breaks the new rule).

## Run it yourself

1. Create a Supabase project and run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Also run `supabase/migrations/0002_security_hardening.sql`.
3. `cp .env.example .env` and fill it in (see the comments in that file).
4. `npm install`, then `ALLOW_SEED=1 npm run seed` (note the printed password, or set `SEED_PASSWORD` first), then `npm run dev` (`i` for the iOS simulator).
5. `npm test` for unit tests (and the RLS integration tests when `.env` and `SEED_PASSWORD` are set), `SEED_PASSWORD=... npm run e2e` for Maestro.

> Use a throwaway project: the seed script creates a SUPER_ADMIN account.

### Features

Todo CRUD with status and due date, multi-image upload with a full-screen viewer, comments, search/filter/sort, infinite scroll, pull to refresh, optimistic updates, due-soon local notifications, and an admin tab (all users with todo counts, all todos filtered by user or status).

### Security model (as built)

RLS on every table: users reach only rows where `user_id = auth.uid()`; `SUPER_ADMIN` can read everything and delete anything. Images live in a private bucket at `<user id>/<todo id>/<file>` with owner-or-admin storage policies and signed URLs. No client write path exists for `profiles.role`. The service-role key is used only by the seed script.
