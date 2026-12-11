-- Each FreshLien project sends from its own provider project (its own sender name, mailboxes,
-- reply CC and writing rules). These columns record how far its one-time setup got, so a
-- launch that was interrupted picks up where it stopped instead of creating a second one.
alter table public.projects add column if not exists provider_status text;
alter table public.projects add column if not exists provider_ready_at timestamptz;
alter table public.projects add column if not exists provider_error text;
create unique index if not exists projects_provider_project on public.projects (provider_project_id) where provider_project_id is not null;
