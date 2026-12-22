-- GoPlaces Database Schema (Supabase / PostgreSQL)
-- Run this in your Supabase SQL Editor to set up tables, RLS, and Google Auth profile sync.

create extension if not exists pgcrypto;

-- 1. Public Profiles (stores ONLY display name and avatar; email stays private in auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Traveler',
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- Auto-create profile on Google Sign-In
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Traveler'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update set
    display_name = excluded.display_name,
    avatar_url = excluded.avatar_url;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Journeys (Groups) - extensible to 'us_states', 'national_parks', etc.
create table if not exists public.journeys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  map_type text not null default 'world_countries',
  invite_code text not null unique default substr(encode(gen_random_bytes(6), 'hex'), 1, 8),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.journeys enable row level security;

-- 3. Journey Members
create table if not exists public.journey_members (
  journey_id uuid not null references public.journeys(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  color_hex text not null default '#0284C7',
  joined_at timestamptz not null default now(),
  primary key (journey_id, user_id)
);

alter table public.journey_members enable row level security;

-- Helper to check membership without RLS recursion
create or replace function public.is_journey_member(target_journey_id uuid)
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.journey_members
    where journey_id = target_journey_id and user_id = auth.uid()
  );
$$;

create policy "Members can view their journeys"
  on public.journeys for select
  to authenticated
  using (public.is_journey_member(id) or created_by = auth.uid());

create policy "Authenticated users can create journeys"
  on public.journeys for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "Members can view members of their journeys"
  on public.journey_members for select
  to authenticated
  using (public.is_journey_member(journey_id));

create policy "Users can join journeys via insert"
  on public.journey_members for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 4. Pins (One pin per user per place in a journey; extensible for cities, year, lat/lng)
create table if not exists public.pins (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  place_id text not null,
  place_name text not null,
  status text not null check (status in ('visited', 'wishlist')),
  year int,
  cities text[] not null default '{}',
  note text,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (journey_id, user_id, place_id)
);

alter table public.pins enable row level security;

create policy "Members can view pins in their journeys"
  on public.pins for select
  to authenticated
  using (public.is_journey_member(journey_id));

create policy "Members can insert their own pins"
  on public.pins for insert
  to authenticated
  with check (public.is_journey_member(journey_id) and auth.uid() = user_id);

create policy "Members can update their own pins"
  on public.pins for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Members can delete their own pins"
  on public.pins for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Future-ready Pin Comments
create table if not exists public.pin_comments (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.pins(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.pin_comments enable row level security;

create policy "Members can view comments on journey pins"
  on public.pin_comments for select
  to authenticated
  using (
    exists (
      select 1 from public.pins p
      where p.id = pin_id and public.is_journey_member(p.journey_id)
    )
  );

create policy "Members can add comments on journey pins"
  on public.pin_comments for insert
  to authenticated
  with check (
    auth.uid() = user_id and
    exists (
      select 1 from public.pins p
      where p.id = pin_id and public.is_journey_member(p.journey_id)
    )
  );

-- 5b. Pin Reactions & +1 Upvotes
create table if not exists public.pin_reactions (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.pins(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('+1', '🔥', '✈️', '😍')),
  created_at timestamptz not null default now(),
  unique (pin_id, user_id, reaction)
);

alter table public.pin_reactions enable row level security;

create policy "Members can view reactions on journey pins"
  on public.pin_reactions for select
  to authenticated
  using (
    exists (
      select 1 from public.pins p
      where p.id = pin_id and public.is_journey_member(p.journey_id)
    )
  );

create policy "Members can add reactions on journey pins"
  on public.pin_reactions for insert
  to authenticated
  with check (
    auth.uid() = user_id and
    exists (
      select 1 from public.pins p
      where p.id = pin_id and public.is_journey_member(p.journey_id)
    )
  );

create policy "Users can remove their own reactions"
  on public.pin_reactions for delete
  to authenticated
  using (auth.uid() = user_id);

-- 6. Secure Invite-Code Join RPC
create or replace function public.join_journey_by_code(code text)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  target_id uuid;
  member_count int;
  palette text[] := array['#E11D48','#0284C7','#0D9488','#D97706','#7C3AED','#059669','#DB2777','#4F46E5'];
  assigned_color text;
begin
  select id into target_id from public.journeys where invite_code = lower(trim(code));
  if target_id is null then
    raise exception 'Invalid invite code';
  end if;

  select count(*) into member_count from public.journey_members where journey_id = target_id;
  assigned_color := palette[(member_count % array_length(palette, 1)) + 1];

  insert into public.journey_members (journey_id, user_id, color_hex)
  values (target_id, auth.uid(), assigned_color)
  on conflict (journey_id, user_id) do nothing;

  return target_id;
end;
$$;

-- Enable Realtime on pins
alter publication supabase_realtime add table public.pins;

-- 7. Preloaded Pins by Gmail (auto-claimed when a user creates/joins/opens a Journey)
create table if not exists public.preloaded_pins (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  map_type text not null default 'world_countries',
  place_id text not null,
  place_name text not null,
  status text not null default 'visited' check (status in ('visited', 'wishlist')),
  year int,
  cities text[] not null default '{}',
  note text,
  created_at timestamptz not null default now(),
  unique (email, map_type, place_id)
);

alter table public.preloaded_pins enable row level security;

create or replace function public.claim_preloaded_pins(target_journey_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  user_email text;
  target_map_type text;
begin
  if auth.uid() is null then return; end if;
  if not public.is_journey_member(target_journey_id) then return; end if;

  select lower(email) into user_email from auth.users where id = auth.uid();
  select map_type into target_map_type from public.journeys where id = target_journey_id;
  if user_email is null or target_map_type is null then return; end if;

  insert into public.pins (journey_id, user_id, place_id, place_name, status, year, cities, note)
  select
    target_journey_id,
    auth.uid(),
    pp.place_id,
    pp.place_name,
    pp.status,
    pp.year,
    pp.cities,
    pp.note
  from public.preloaded_pins pp
  where lower(pp.email) = user_email
    and pp.map_type = target_map_type
  on conflict (journey_id, user_id, place_id) do nothing;
end;
$$;

-- 8. Preloaded Journey Memberships by Gmail (auto-claimed on login)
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
