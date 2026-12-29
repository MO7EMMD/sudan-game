-- Nile game saves. Apply in the Supabase SQL editor for the game project.
-- Guests never touch this table. Signed-in players can only read and write their own row.

create table if not exists public.nile_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  x double precision not null,
  y double precision not null default 0,
  z double precision not null,
  heading double precision not null default 3.141592653589793,
  tea_count integer not null default 0 check (tea_count >= 0 and tea_count <= 5),
  tea_ids integer[] not null default '{}',
  in_vehicle boolean not null default false,
  vehicle_kind text check (vehicle_kind is null or vehicle_kind in ('sedan', 'raksha', 'pickup')),
  updated_at timestamptz not null default now()
);

alter table public.nile_saves enable row level security;

revoke all on table public.nile_saves from anon, authenticated, public;
grant select, insert, update on table public.nile_saves to authenticated;

drop policy if exists "nile saves select own" on public.nile_saves;
drop policy if exists "nile saves insert own" on public.nile_saves;
drop policy if exists "nile saves update own" on public.nile_saves;

create policy "nile saves select own"
  on public.nile_saves
  for select
  to authenticated
  using ( (select auth.uid()) = user_id );

create policy "nile saves insert own"
  on public.nile_saves
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "nile saves update own"
  on public.nile_saves
  for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );
