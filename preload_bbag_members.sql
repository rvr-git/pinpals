-- Run this in Supabase SQL Editor to:
-- 1. Create preloaded_memberships + claim_preloaded_memberships()
-- 2. Register all 14 BBAG Gmail accounts for BBAG Crew, BBAG US-States, and BBAG Parks
-- 3. Immediately add any of the 14 who already signed in, and push their preloaded pins!

create table if not exists public.preloaded_memberships (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  journey_id uuid not null references public.journeys(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (email, journey_id)
);

alter table public.preloaded_memberships enable row level security;

create or replace function public.claim_preloaded_memberships()
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  user_email text;
  rec record;
  member_count int;
  palette text[] := array['#E11D48','#0284C7','#0D9488','#D97706','#7C3AED','#059669','#DB2777','#4F46E5'];
  assigned_color text;
begin
  if auth.uid() is null then return; end if;
  select lower(email) into user_email from auth.users where id = auth.uid();
  if user_email is null then return; end if;

  for rec in
    select pm.journey_id
    from public.preloaded_memberships pm
    where lower(pm.email) = user_email
  loop
    select count(*) into member_count from public.journey_members where journey_id = rec.journey_id;
    assigned_color := palette[(member_count % array_length(palette, 1)) + 1];

    insert into public.journey_members (journey_id, user_id, color_hex)
    values (rec.journey_id, auth.uid(), assigned_color)
    on conflict (journey_id, user_id) do nothing;

    perform public.claim_preloaded_pins(rec.journey_id);
  end loop;
end;
$$;

-- Register all 14 emails for the 3 BBAG Journeys (works for future AND existing users)
with target_emails(email) as (
  values
    ('roops14@gmail.com'),
    ('sgkrishnan@gmail.com'),
    ('subha.argulkar@gmail.com'),
    ('navin.argulkar@gmail.com'),
    ('vidya.ravi@gmail.com'),
    ('ravi.ramachandran@gmail.com'),
    ('prakash.easwaran@gmail.com'),
    ('suja.prakash@gmail.com'),
    ('meghanah@gmail.com'),
    ('ashwathk@gmail.com'),
    ('latha.sivasub@gmail.com'),
    ('goutham.bellary@gmail.com'),
    ('naveendorai@gmail.com'),
    ('bhanu.naveen@gmail.com')
),
target_journeys as (
  select id from public.journeys
  where name in (
    'BBAG Crew', 'BBAG Crew (World)',
    'BBAG US-States', 'BBAG US-States (US States)',
    'BBAG Parks', 'BBAG Parks (Parks)'
  )
)
insert into public.preloaded_memberships (email, journey_id)
select lower(te.email), tj.id
from target_emails te
cross join target_journeys tj
on conflict (email, journey_id) do nothing;

-- Immediately add any of the 14 users who have ALREADY signed into PinPals
with palette as (
  select array['#E11D48','#0284C7','#0D9488','#D97706','#7C3AED','#059669','#DB2777','#4F46E5'] as colors
)
insert into public.journey_members (journey_id, user_id, color_hex)
select
  pm.journey_id,
  u.id,
  (select colors[(abs(hashtext(u.id::text)) % 8) + 1] from palette)
from public.preloaded_memberships pm
join auth.users u on lower(u.email) = lower(pm.email)
on conflict (journey_id, user_id) do nothing;

-- Immediately push all preloaded pins (World + US States) for those existing users
insert into public.pins (journey_id, user_id, place_id, place_name, status, year, cities, note)
select jm.journey_id, u.id, pp.place_id, pp.place_name, pp.status, pp.year, pp.cities, pp.note
from public.preloaded_pins pp
join auth.users u on lower(u.email) = lower(pp.email)
join public.journey_members jm on jm.user_id = u.id
join public.journeys j on j.id = jm.journey_id and j.map_type = pp.map_type
on conflict (journey_id, user_id, place_id) do nothing;
