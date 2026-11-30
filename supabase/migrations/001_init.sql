-- FreshLien Autopilot: core schema
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  company text,
  plan text not null default 'trial',
  created_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  goal text not null check (goal in ('find_buyers','find_investors','find_customers')),
  brief jsonb not null,
  proposal jsonb,
  status text not null default 'draft' check (status in ('draft','proposed','approved','launching','active','paused','stopped','failed')),
  provider_project_id text,
  provider_campaign_id text,
  daily_budget_usd numeric(8,2),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns on delete cascade,
  name text,
  email text,
  company text,
  status text not null default 'contacted',
  last_reply text,
  last_reply_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.leads enable row level security;

create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own campaigns" on public.campaigns for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own leads" on public.leads for select using (
  exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid())
);
