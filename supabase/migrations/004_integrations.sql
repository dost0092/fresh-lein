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
