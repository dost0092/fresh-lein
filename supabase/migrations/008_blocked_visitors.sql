-- FreshLien: internet addresses closed off from the whole website.
-- When someone uses an email on a blocked domain (litehaus.co) anywhere on the site, their
-- address is saved here and every page of freshlien.com refuses it until the entry expires.
-- Delete a row (Supabase > Table editor > blocked_ips) to let an address back in early.
-- Safe to run more than once.

create table if not exists public.blocked_ips (
  ip text primary key,
  reason text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days'
);
alter table public.blocked_ips enable row level security;  -- no policies: invisible to clients
create index if not exists blocked_ips_expires_at on public.blocked_ips (expires_at);
