-- FreshLien 005: Data Rooms. Files and decks you share with investors or buyers through
-- tracked links, and who opened what for how long. Safe to run again.

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  summary text not null default '',
  kind text not null default 'raise' check (kind in ('raise', 'property', 'sale')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rooms_owner on public.rooms (owner_id, updated_at desc);

create table if not exists public.room_items (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  folder text not null default 'Pitch materials',
  name text not null,
  kind text not null default 'file' check (kind in ('file', 'deck')),
  mime text not null default '',
  size bigint not null default 0,
  storage_path text,
  deck jsonb,
  visible boolean not null default true,
  uploaded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists room_items_room on public.room_items (room_id, folder, created_at);

create table if not exists public.room_links (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  token text not null unique,
  require_email boolean not null default true,
  allow_download boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists room_links_room on public.room_links (room_id);

create table if not exists public.room_visits (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.room_links(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  email text not null default '',
  name text not null default '',
  device text not null default '',
  seconds integer not null default 0,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists room_visits_room on public.room_visits (room_id, last_seen_at desc);

create table if not exists public.room_item_views (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.room_visits(id) on delete cascade,
  item_id uuid not null references public.room_items(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  seconds integer not null default 0,
  pages jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists room_item_views_visit on public.room_item_views (visit_id);
create index if not exists room_item_views_item on public.room_item_views (item_id);

alter table public.rooms enable row level security;
alter table public.room_items enable row level security;
alter table public.room_links enable row level security;
alter table public.room_visits enable row level security;
alter table public.room_item_views enable row level security;

-- Owners can read their own rows. All writes, and everything a visitor does, go through
-- the server with the service role after checking the link.
drop policy if exists "rooms: read own" on public.rooms;
create policy "rooms: read own" on public.rooms for select using (owner_id = (select auth.uid()));
drop policy if exists "room_items: read own" on public.room_items;
create policy "room_items: read own" on public.room_items for select using (owner_id = (select auth.uid()));
drop policy if exists "room_links: read own" on public.room_links;
create policy "room_links: read own" on public.room_links for select using (owner_id = (select auth.uid()));
drop policy if exists "room_visits: read own" on public.room_visits;
create policy "room_visits: read own" on public.room_visits for select using (owner_id = (select auth.uid()));
drop policy if exists "room_item_views: read own" on public.room_item_views;
create policy "room_item_views: read own" on public.room_item_views for select using (
  exists (select 1 from public.rooms r where r.id = room_id and r.owner_id = (select auth.uid()))
);

-- Private bucket for room files. Only the server hands out short-lived links to them.
insert into storage.buckets (id, name, public, file_size_limit)
values ('rooms', 'rooms', false, 52428800)
on conflict (id) do nothing;
