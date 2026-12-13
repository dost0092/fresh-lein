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
