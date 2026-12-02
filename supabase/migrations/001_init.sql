-- FreshLien: accounts and workspace data.
-- Safe to run more than once, on an empty project or over the earlier draft schema.
-- Supabase → SQL editor → paste → Run.

create extension if not exists pgcrypto;

-- ── Shared helpers ───────────────────────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ── Profiles: one per user, created on sign-up ───────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists name text not null default '';
alter table public.profiles add column if not exists company text not null default '';
alter table public.profiles add column if not exists website text not null default '';
alter table public.profiles add column if not exists offer text not null default '';
alter table public.profiles add column if not exists signature text not null default '';
alter table public.profiles add column if not exists default_budget_usd numeric(8,2) not null default 15;
alter table public.profiles add column if not exists max_budget_usd numeric(8,2) not null default 50;
alter table public.profiles add column if not exists plan text not null default 'free';
alter table public.profiles add column if not exists onboarded boolean not null default false;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles alter column plan set default 'free';

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, company)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'name', ''), coalesce(new.raw_user_meta_data->>'company', ''))
  on conflict (id) do nothing;
  insert into public.workspaces (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;

-- ── Workspace: canvas boards, Deal Room link, usage (the browser state, synced) ──
create table if not exists public.workspaces (
  user_id uuid primary key references auth.users on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
drop trigger if exists workspaces_touch on public.workspaces;
create trigger workspaces_touch before update on public.workspaces for each row execute function public.touch_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ── Campaigns ────────────────────────────────────────────────
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.campaigns drop constraint if exists campaigns_goal_check;
alter table public.campaigns drop constraint if exists campaigns_status_check;
alter table public.campaigns add column if not exists name text not null default '';
alter table public.campaigns add column if not exists goal text not null default 'customers';
alter table public.campaigns add column if not exists brief jsonb;
alter table public.campaigns add column if not exists proposal jsonb;
alter table public.campaigns add column if not exists status text not null default 'draft';
alter table public.campaigns add column if not exists provider_project_id text;
alter table public.campaigns add column if not exists provider_campaign_id text;
alter table public.campaigns add column if not exists volume integer not null default 0;
alter table public.campaigns add column if not exists daily_budget_usd numeric(8,2);
alter table public.campaigns add column if not exists demo boolean not null default false;
alter table public.campaigns add column if not exists approved_at timestamptz;
alter table public.campaigns add column if not exists updated_at timestamptz not null default now();
alter table public.campaigns add constraint campaigns_goal_check check (goal in ('investors','buyers','customers','partners','hiring','find_buyers','find_investors','find_customers'));
alter table public.campaigns add constraint campaigns_status_check check (status in ('draft','proposed','approved','launching','review','active','paused','stopped','failed','archived'));
create unique index if not exists campaigns_provider_id on public.campaigns (provider_campaign_id) where provider_campaign_id is not null;
create index if not exists campaigns_owner on public.campaigns (owner_id, created_at desc);
drop trigger if exists campaigns_touch on public.campaigns;
create trigger campaigns_touch before update on public.campaigns for each row execute function public.touch_updated_at();

-- ── Leads: people who replied or turned hot ──────────────────
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.leads add column if not exists owner_id uuid references public.profiles on delete cascade;
alter table public.leads add column if not exists provider_person_id text;
alter table public.leads add column if not exists name text;
alter table public.leads add column if not exists email text;
alter table public.leads add column if not exists title text;
alter table public.leads add column if not exists company text;
alter table public.leads add column if not exists country text;
alter table public.leads add column if not exists linkedin_url text;
alter table public.leads add column if not exists status text not null default 'contacted';
alter table public.leads add column if not exists hot boolean not null default false;
alter table public.leads add column if not exists why_hot text;
alter table public.leads add column if not exists note text;
alter table public.leads add column if not exists last_reply text;
alter table public.leads add column if not exists last_reply_at timestamptz;
alter table public.leads add column if not exists updated_at timestamptz not null default now();
create unique index if not exists leads_campaign_person on public.leads (campaign_id, provider_person_id);
create index if not exists leads_owner on public.leads (owner_id, updated_at desc);
drop trigger if exists leads_touch on public.leads;
create trigger leads_touch before update on public.leads for each row execute function public.touch_updated_at();

-- ── Do-not-contact list ──────────────────────────────────────
create table if not exists public.suppressions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('email','domain')),
  value text not null,
  created_at timestamptz not null default now(),
  unique (owner_id, kind, value)
);

-- ── Deal Room links issued ───────────────────────────────────
create table if not exists public.deal_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  url text not null,
  sources text[] not null default '{}',
  issued_at timestamptz not null default now()
);

-- ── Provider events (replies, hot leads, meetings) as they arrive ──
create table if not exists public.lead_events (
  id uuid primary key default gen_random_uuid(),
  delivery_id text unique,
  event text not null,
  owner_id uuid references public.profiles on delete cascade,
  provider_campaign_id text,
  provider_person_id text,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists lead_events_owner on public.lead_events (owner_id, created_at desc);

-- ── Booked calls from the public booking page (server writes only) ──
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  company text,
  topic text,
  starts_at timestamptz not null,
  timezone text,
  created_at timestamptz not null default now()
);

-- ── Registered provider webhooks and their signing secrets (server only) ──
create table if not exists public.provider_webhooks (
  id text primary key,
  project_id text not null,
  url text not null,
  secret text not null,
  events text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ── Row-level security: everyone sees only their own rows ────
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.campaigns enable row level security;
alter table public.leads enable row level security;
alter table public.suppressions enable row level security;
alter table public.deal_rooms enable row level security;
alter table public.lead_events enable row level security;
alter table public.bookings enable row level security;          -- no policies: server only
alter table public.provider_webhooks enable row level security; -- no policies: server only

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "own workspace" on public.workspaces;
create policy "own workspace" on public.workspaces for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own campaigns" on public.campaigns;
create policy "own campaigns" on public.campaigns for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "own leads" on public.leads;
create policy "own leads" on public.leads for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "own suppressions" on public.suppressions;
create policy "own suppressions" on public.suppressions for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "own deal rooms" on public.deal_rooms;
create policy "own deal rooms" on public.deal_rooms for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "own events" on public.lead_events;
create policy "own events" on public.lead_events for select using (auth.uid() = owner_id);

-- Users who signed up before this ran get their profile and workspace too.
insert into public.profiles (id, email) select id, coalesce(email, '') from auth.users on conflict (id) do nothing;
insert into public.workspaces (user_id) select id from auth.users on conflict (user_id) do nothing;
