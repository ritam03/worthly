-- Worthly Slice 3: keep the name typed at sign-up (or the Google profile name).
-- The app sends it as user metadata `display_name`; Google provides `full_name` / `name`.
-- Same function as 0001 otherwise; EXECUTE stays revoked from API roles (0002).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_settings (user_id, display_name, updated_at)
  values (
    new.id,
    nullif(left(trim(coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      ''
    )), 60), ''),
    now()
  );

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

-- create or replace keeps existing grants, but be explicit: this is a trigger, not an API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
