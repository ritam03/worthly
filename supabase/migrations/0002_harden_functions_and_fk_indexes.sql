-- Worthly: fixes from the Supabase database advisor after 0001 (2026-11-27).

-- 1) Trigger functions are not an API. Supabase exposes public functions as /rest/v1/rpc/*, so
--    remove EXECUTE from API roles. Triggers still fire: Postgres checks EXECUTE only when a
--    trigger is created, not when it runs.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_server_fields() from public, anon, authenticated;

-- 2) Cover the (user_id, category_id) foreign keys, so changing a category does not scan entries.
create index quick_items_user_category_idx on public.quick_items (user_id, category_id);
create index expenses_user_category_idx on public.expenses (user_id, category_id);
create index time_entries_user_category_idx on public.time_entries (user_id, category_id);
create index budgets_user_category_idx on public.budgets (user_id, category_id);
