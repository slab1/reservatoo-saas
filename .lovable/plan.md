
Root cause confirmed from live auth logs and current DB function definition:

- Signup fails with `SQLSTATE 42P10: there is no unique or exclusion constraint matching the ON CONFLICT specification`.
- `public.handle_new_user()` currently does:
  - `INSERT INTO public.user_roles (user_id, role) ... ON CONFLICT (user_id) DO NOTHING`
- But `public.user_roles` no longer has a unique constraint on `user_id` alone (it has `UNIQUE (user_id, role)`), so this `ON CONFLICT` target is invalid and aborts signup.

Implementation plan (targeted signup fix):

1) Create one new SQL migration to patch `public.handle_new_user()`
- Keep existing profile + loyalty logic.
- Change only the role insert conflict target to match real schema:
  - from `ON CONFLICT (user_id) DO NOTHING`
  - to `ON CONFLICT (user_id, role) DO NOTHING`
- Keep function in `public` schema, `SECURITY DEFINER`, `search_path = public`.

2) Do a quick defensive consistency pass in the same function
- Ensure inserted default role remains `'customer'`.
- Keep loyalty insert as `ON CONFLICT (user_id) DO NOTHING` (valid because `loyalty_points` has unique on `user_id`).
- No trigger changes needed (current `on_auth_user_created` trigger is correct).

3) Validate after migration
- Confirm function text in DB now shows `ON CONFLICT (user_id, role)`.
- Retest signup with a brand-new email from `/signup`.
- Confirm auth logs no longer show 500/42P10 for `/signup`.

Technical notes:
- This is a schema/runtime mismatch introduced after removing `user_roles` unique-on-`user_id` constraint.
- The frontend signup form is not the blocker here; backend trigger failure is.
- Minimal-risk fix: patch one function, no table shape changes, no auth provider config changes.

Expected outcome:
- Signup completes successfully again.
- New users consistently get profile + default customer role + loyalty initialization without transaction failure.
