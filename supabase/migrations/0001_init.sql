-- Worthly: initial cloud schema (copied from docs/DATA_MODEL.md section 5).
-- Apply once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Never edit this file after it has been applied; add 0002_*.sql instead.

-- ---------- Types ----------
create type public.category_kind as enum ('money', 'time');

-- ---------- Tables ----------
create table public.categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind public.category_kind not null,
  name text not null check (char_length(trim(name)) between 1 and 40),
  icon text not null default 'tag',
  color text not null default '#059669' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order integer not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.quick_items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  name text not null check (char_length(trim(name)) between 1 and 40),
  default_amount_paise bigint check (default_amount_paise is null or default_amount_paise between 1 and 999999999),
  default_duration_minutes integer check (default_duration_minutes is null or default_duration_minutes between 1 and 1440),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);

create table public.expenses (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  amount_paise bigint not null check (amount_paise between 1 and 999999999),
  note text check (note is null or char_length(note) <= 200),
  entry_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);
create index expenses_user_date_idx on public.expenses (user_id, entry_date);

create table public.time_entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  activity text check (activity is null or char_length(activity) <= 60),
  duration_minutes integer not null check (duration_minutes between 1 and 1440),
  entry_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);
create index time_entries_user_date_idx on public.time_entries (user_id, entry_date);

create table public.budgets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid,                       -- null = overall budget
  amount_paise bigint not null check (amount_paise between 1 and 999999999),
  period text not null default 'monthly' check (period = 'monthly'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 60),
  monthly_income_paise bigint check (monthly_income_paise is null or monthly_income_paise >= 0),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  server_updated_at timestamptz not null default now()
);

-- ---------- Server-side sync trigger ----------
-- 1) clamps absurd future client clocks
-- 2) silently ignores stale updates (older edit never overwrites a newer one)
-- 3) stamps server_updated_at, which devices use as their download cursor
create or replace function public.set_server_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.updated_at > now() + interval '5 minutes' then
    new.updated_at := now();
  end if;

  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return null;                         -- stale write: skip, keep the newer row
    end if;
    new.user_id := old.user_id;            -- owner can never change
    new.created_at := old.created_at;
  end if;

  new.server_updated_at := now();
  return new;
end;
$$;

-- ---------- Triggers, RLS and sync index on every table ----------
do $$
declare t text;
begin
  foreach t in array array['categories','quick_items','expenses','time_entries','budgets','user_settings']
  loop
    execute format('alter table public.%I enable row level security', t);

    execute format($p$create policy "select own rows" on public.%I
      for select to authenticated using ((select auth.uid()) = user_id)$p$, t);
    execute format($p$create policy "insert own rows" on public.%I
      for insert to authenticated with check ((select auth.uid()) = user_id)$p$, t);
    execute format($p$create policy "update own rows" on public.%I
      for update to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id)$p$, t);
    -- No DELETE policy on purpose: rows are soft-deleted, never hard-deleted by clients.

    execute format('create trigger set_server_fields before insert or update on public.%I
      for each row execute function public.set_server_fields()', t);
    -- user_settings has no id column (its key is user_id), so its index ends at server_updated_at.
    -- (DATA_MODEL.md section 5 listed `id` for every table, which fails on user_settings.)
    execute format('create index %I on public.%I (user_id, server_updated_at%s)',
      t || '_sync_idx', t, case when t = 'user_settings' then '' else ', id' end);
  end loop;
end $$;

-- ---------- Defaults for new users (created once, on the server) ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_settings (user_id, updated_at) values (new.id, now());

  insert into public.categories (id, user_id, kind, name, icon, color, sort_order, updated_at)
  select gen_random_uuid(), new.id, v.kind::public.category_kind, v.name, v.icon, v.color, v.ord, now()
  from (values
    ('money','PG Rent','home','#0EA5E9',1),
    ('money','Food','food','#F97316',2),
    ('money','Office Transport','bus','#6366F1',3),
    ('money','Weekend Plans','glass-cocktail','#EC4899',4),
    ('money','Course Subscription','school','#8B5CF6',5),
    ('money','Shopping','shopping','#EAB308',6),
    ('money','Health','heart-pulse','#EF4444',7),
    ('money','Misc','dots-horizontal','#64748B',8),
    ('time','Sleep','power-sleep','#4F46E5',1),
    ('time','Office','briefcase','#0EA5E9',2),
    ('time','Personal Learning','book-open-variant','#059669',3),
    ('time','Social Media','share-variant','#EC4899',4),
    ('time','Phone Addiction','cellphone','#EF4444',5),
    ('time','Cooking','chef-hat','#F97316',6),
    ('time','Eating','silverware-fork-knife','#EAB308',7),
    ('time','Commute','train-car','#6366F1',8),
    ('time','Exercise','dumbbell','#14B8A6',9),
    ('time','Other','dots-horizontal','#64748B',10)
  ) as v(kind, name, icon, color, ord);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Data API access (added in Slice 2, see docs/PROGRESS.md deviations) ----------
-- Supabase can be set to NOT expose new tables automatically. Grant exactly what the app needs:
-- signed-in users may read, insert and update (RLS above limits them to their own rows).
-- No DELETE (soft deletes only) and nothing for anonymous visitors.
grant usage on schema public to authenticated;
grant select, insert, update on
  public.categories, public.quick_items, public.expenses,
  public.time_entries, public.budgets, public.user_settings
to authenticated;
revoke all on
  public.categories, public.quick_items, public.expenses,
  public.time_entries, public.budgets, public.user_settings
from anon;
-- Defense in depth: TRUNCATE is not covered by RLS, and clients never hard-delete.
revoke delete, truncate on
  public.categories, public.quick_items, public.expenses,
  public.time_entries, public.budgets, public.user_settings
from authenticated;
