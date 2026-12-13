-- FreshLien: full database setup. Paste into Supabase → SQL Editor → Run. Safe to run again.

-- ===== 001_init.sql =====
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

-- ===== 002_subscribers.sql =====
-- Newsletter sign-ups from the site footer. Written by the server only (service role).
create table if not exists public.subscribers (
  email text primary key,
  source text not null default 'footer',
  created_at timestamptz not null default now()
);
alter table public.subscribers enable row level security; -- no policies: server only

-- ===== 003_platform.sql =====
-- FreshLien platform: projects, autopilot campaigns, email credits, replies, payments.
-- Run after 001_init.sql and 002_subscribers.sql. Safe to run more than once.
-- Supabase → SQL editor → paste → Run.
--
-- Built for the free tier: narrow rows, no large logs, one index per hot query,
-- policies written as (select auth.uid()) so Postgres evaluates them once per query.

create extension if not exists pgcrypto;

-- ── Profiles: plan and credit balance live here, so every page reads one row ──
alter table public.profiles add column if not exists email_balance integer not null default 0;
alter table public.profiles add column if not exists paid_ever boolean not null default false;
alter table public.profiles add column if not exists plan_renews_at timestamptz;
alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists timezone text not null default 'UTC';
alter table public.profiles add column if not exists daily_pace integer not null default 40;
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free','starter','growth','scale'));
alter table public.profiles drop constraint if exists profiles_pace_check;
alter table public.profiles add constraint profiles_pace_check check (daily_pace between 5 and 500);
-- Older drafts used 'pro'; it maps to growth.
update public.profiles set plan = 'growth' where plan = 'pro';

-- ── Projects: one per company or offer the account runs outreach for ──
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  name text not null,
  website text not null default '',
  summary text not null default '',
  offer text not null default '',
  goal text not null default 'customers',
  vertical text not null default 'sales',
  sender_name text not null default '',
  provider_project_id bigint,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_goal_check check (goal in ('investors','buyers','customers','partners','hiring')),
  constraint projects_vertical_check check (vertical in ('fundraising','real_estate','sales','partners','hiring'))
);
create index if not exists projects_owner on public.projects (owner_id, created_at desc) where not archived;
drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();

-- ── Campaigns: tied to a project, autopilot on by default ──
alter table public.campaigns add column if not exists project_id uuid references public.projects on delete cascade;
alter table public.campaigns add column if not exists autopilot boolean not null default true;
alter table public.campaigns add column if not exists daily_pace integer not null default 40;
alter table public.campaigns add column if not exists emails_sent integer not null default 0;
alter table public.campaigns add column if not exists emails_billed integer not null default 0;
alter table public.campaigns add column if not exists replies integer not null default 0;
alter table public.campaigns add column if not exists hot integer not null default 0;
alter table public.campaigns add column if not exists stop_reason text;
alter table public.campaigns add column if not exists synced_at timestamptz;
create index if not exists campaigns_project on public.campaigns (project_id, created_at desc);
-- The usage sync walks live campaigns only.
create index if not exists campaigns_live on public.campaigns (owner_id) where status in ('launching','review','active') and provider_campaign_id is not null;

-- ── Email credits: an append-only ledger. One email = one credit. ──
-- Positive rows add emails (free grant, plan, top-up); negative rows are emails sent.
-- `ref` makes every write idempotent (Stripe event id, or campaign + sent total).
create table if not exists public.credit_ledger (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles on delete cascade,
  delta integer not null,
  reason text not null,
  ref text,
  amount_cents integer not null default 0,
  campaign_id uuid references public.campaigns on delete set null,
  created_at timestamptz not null default now(),
  constraint credit_reason_check check (reason in ('free','plan','topup','send','refund','adjust'))
);
create unique index if not exists credit_ledger_ref on public.credit_ledger (ref) where ref is not null;
create index if not exists credit_ledger_owner on public.credit_ledger (owner_id, created_at desc);

-- The balance on the profile follows the ledger, so reads never sum it.
create or replace function public.apply_credit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set email_balance = email_balance + new.delta where id = new.owner_id;
  return new;
end $$;
drop trigger if exists credit_ledger_apply on public.credit_ledger;
create trigger credit_ledger_apply after insert on public.credit_ledger for each row execute function public.apply_credit();

-- Bills the emails a campaign has sent since the last sync. Safe to call repeatedly:
-- only the difference between the provider's total and what was billed is charged.
create or replace function public.bill_campaign(p_campaign uuid, p_sent integer, p_replies integer, p_hot integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  c record;
  owed integer;
begin
  select id, owner_id, emails_billed into c from public.campaigns where id = p_campaign for update;
  if not found then return 0; end if;
  owed := greatest(0, coalesce(p_sent, 0) - c.emails_billed);
  if owed > 0 then
    insert into public.credit_ledger (owner_id, delta, reason, ref, campaign_id)
    values (c.owner_id, -owed, 'send', 'send:' || p_campaign || ':' || p_sent, p_campaign)
    on conflict do nothing;
  end if;
  update public.campaigns
     set emails_sent = greatest(emails_sent, coalesce(p_sent, 0)),
         emails_billed = greatest(emails_billed, coalesce(p_sent, 0)),
         replies = coalesce(p_replies, replies),
         hot = coalesce(p_hot, hot),
         synced_at = now()
   where id = p_campaign;
  return owed;
end $$;
revoke all on function public.bill_campaign(uuid, integer, integer, integer) from public, anon, authenticated;

-- ── Replies: one row per person who answered. Free accounts read the first two. ──
create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  campaign_id uuid references public.campaigns on delete cascade,
  provider_campaign_id text not null,
  provider_person_id text not null,
  sentiment text not null default 'other',
  received_at timestamptz not null default now(),
  unlocked boolean not null default false,
  handled boolean not null default false,
  created_at timestamptz not null default now(),
  unique (provider_campaign_id, provider_person_id)
);
create index if not exists replies_owner on public.replies (owner_id, received_at desc);
create index if not exists replies_unlocked on public.replies (owner_id) where unlocked;

-- ── Payments: Stripe checkouts, written only by the signed webhook ──
create table if not exists public.payments (
  id text primary key,
  owner_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('plan','topup')),
  plan text,
  emails integer not null default 0,
  amount_cents integer not null default 0,
  currency text not null default 'usd',
  created_at timestamptz not null default now()
);
create index if not exists payments_owner on public.payments (owner_id, created_at desc);

-- ── Bookings: add status, and stop double booking of the same slot ──
alter table public.bookings add column if not exists status text not null default 'booked';
create unique index if not exists bookings_slot on public.bookings (starts_at) where status = 'booked';

-- ── Events from the sending provider: keep 30 days, enough to replay ──
create index if not exists lead_events_created on public.lead_events (created_at);
create or replace function public.prune_events() returns void
language sql security definer set search_path = public as $$
  delete from public.lead_events where created_at < now() - interval '30 days';
$$;
revoke all on function public.prune_events() from public, anon, authenticated;

-- ── New accounts: profile, workspace and the free 100 emails ──
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, company)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', ''), coalesce(new.raw_user_meta_data->>'company', ''))
  on conflict (id) do nothing;
  insert into public.workspaces (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.credit_ledger (owner_id, delta, reason, ref) values (new.id, 100, 'free', 'free:' || new.id) on conflict do nothing;
  return new;
end $$;

-- Accounts made before this migration get their free emails once.
insert into public.credit_ledger (owner_id, delta, reason, ref)
select id, 100, 'free', 'free:' || id from public.profiles
on conflict do nothing;

-- ── Row-level security ──
alter table public.projects enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.replies enable row level security;
alter table public.payments enable row level security;

-- Faster form of the 001 policies.
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using ((select auth.uid()) = id);
drop policy if exists "own profile update" on public.profiles;
-- Users edit their details; plan, balance and billing fields are server-only (see trigger below).
create policy "own profile update" on public.profiles for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists "own workspace" on public.workspaces;
create policy "own workspace" on public.workspaces for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "own campaigns" on public.campaigns;
create policy "own campaigns" on public.campaigns for select using ((select auth.uid()) = owner_id);
drop policy if exists "own leads" on public.leads;
create policy "own leads" on public.leads for all using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "own suppressions" on public.suppressions;
create policy "own suppressions" on public.suppressions for all using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "own deal rooms" on public.deal_rooms;
create policy "own deal rooms" on public.deal_rooms for all using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "own events" on public.lead_events;
create policy "own events" on public.lead_events for select using ((select auth.uid()) = owner_id);

drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects for all using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "own credits" on public.credit_ledger;
create policy "own credits" on public.credit_ledger for select using ((select auth.uid()) = owner_id);
drop policy if exists "own replies" on public.replies;
create policy "own replies" on public.replies for select using ((select auth.uid()) = owner_id);
drop policy if exists "own payments" on public.payments;
create policy "own payments" on public.payments for select using ((select auth.uid()) = owner_id);

-- A signed-in user can't raise their own plan or balance from the browser.
create or replace function public.guard_profile() returns trigger
language plpgsql as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    new.plan := old.plan;
    new.email_balance := old.email_balance;
    new.paid_ever := old.paid_ever;
    new.plan_renews_at := old.plan_renews_at;
    new.stripe_customer_id := old.stripe_customer_id;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile();

-- ===== 004_integrations.sql =====
-- FreshLien 004: per-account integrations (Slack alerts, webhooks, booking link).
-- Small and free-tier friendly: one row per account per integration. Safe to run again.

create table if not exists public.integrations (
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('slack', 'webhook', 'booking')),
  config jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  last_ok_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  primary key (owner_id, kind)
);

alter table public.integrations enable row level security;

-- Users can see their own integrations. Writes go through the server (service role),
-- which validates URLs before saving.
drop policy if exists "integrations: read own" on public.integrations;
create policy "integrations: read own" on public.integrations
  for select using (owner_id = (select auth.uid()));

-- ===== 005_data_rooms.sql =====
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

-- 006_provider_projects.sql
-- Each FreshLien project sends from its own provider project (its own sender name, mailboxes,
-- reply CC and writing rules). These columns record how far its one-time setup got, so a
-- launch that was interrupted picks up where it stopped instead of creating a second one.
alter table public.projects add column if not exists provider_status text;
alter table public.projects add column if not exists provider_ready_at timestamptz;
alter table public.projects add column if not exists provider_error text;
create unique index if not exists projects_provider_project on public.projects (provider_project_id) where provider_project_id is not null;

-- ===== 007_blocked_domains.sql =====
-- FreshLien: email domains that may never have an account.
-- The app refuses them too (lib/blocked.ts); this stops it at the source, so no sign-up path,
-- Google or email code, can create one. Safe to run more than once.

create table if not exists public.blocked_domains (
  domain text primary key check (domain = lower(domain)),
  created_at timestamptz not null default now()
);
alter table public.blocked_domains enable row level security;  -- no policies: invisible to clients

insert into public.blocked_domains (domain) values ('litehaus.co') on conflict do nothing;

create or replace function public.refuse_blocked_domain() returns trigger
language plpgsql security definer set search_path = public as $$
declare d text := lower(split_part(coalesce(new.email, ''), '@', 2));
begin
  if d <> '' and exists (select 1 from public.blocked_domains b where d = b.domain or d like '%.' || b.domain) then
    raise exception 'This email can''t be used with FreshLien.' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists refuse_blocked_domain on auth.users;
create trigger refuse_blocked_domain before insert or update of email on auth.users
  for each row execute function public.refuse_blocked_domain();

-- Accounts that already exist on a blocked domain can no longer sign in or use the app.
-- To delete them for good as well (this cannot be undone), run this separately:
--   delete from auth.users u
--    where exists (select 1 from public.blocked_domains b
--                   where lower(split_part(u.email, '@', 2)) = b.domain
--                      or lower(split_part(u.email, '@', 2)) like '%.' || b.domain);
