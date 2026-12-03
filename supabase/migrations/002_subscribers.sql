-- Newsletter sign-ups from the site footer. Written by the server only (service role).
create table if not exists public.subscribers (
  email text primary key,
  source text not null default 'footer',
  created_at timestamptz not null default now()
);
alter table public.subscribers enable row level security; -- no policies: server only
