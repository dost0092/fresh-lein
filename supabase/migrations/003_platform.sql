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
