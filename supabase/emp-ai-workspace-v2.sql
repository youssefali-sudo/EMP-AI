-- EMP AI workspace hardening and feature-completion migration
-- Safe to run more than once in Supabase SQL Editor.

-- Conversations: allow every agent currently exposed by the web app.
alter table public.conversations
  drop constraint if exists conversations_agent_id_check;
alter table public.conversations
  add constraint conversations_agent_id_check
  check (agent_id in ('general','developer','researcher','tutor','writer','analyst','reasoner','educator'));

-- User-owned projects.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_created_idx
  on public.projects (user_id, created_at desc);
alter table public.projects enable row level security;
drop policy if exists "Users can read their own projects" on public.projects;
create policy "Users can read their own projects" on public.projects
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can create their own projects" on public.projects;
create policy "Users can create their own projects" on public.projects
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update their own projects" on public.projects;
create policy "Users can update their own projects" on public.projects
  for update to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own projects" on public.projects;
create policy "Users can delete their own projects" on public.projects
  for delete to authenticated using (auth.uid() = user_id);
grant select, insert, update, delete on public.projects to authenticated;

-- Private file library metadata.
create table if not exists public.library_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  path text not null unique,
  mime_type text not null default 'application/octet-stream',
  size bigint not null default 0 check (size >= 0),
  created_at timestamptz not null default now()
);
create index if not exists library_files_user_created_idx
  on public.library_files (user_id, created_at desc);
alter table public.library_files enable row level security;
drop policy if exists "Users can read their own library files" on public.library_files;
create policy "Users can read their own library files" on public.library_files
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can add their own library files" on public.library_files;
create policy "Users can add their own library files" on public.library_files
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own library files" on public.library_files;
create policy "Users can delete their own library files" on public.library_files
  for delete to authenticated using (auth.uid() = user_id);
grant select, insert, delete on public.library_files to authenticated;

-- Private bucket and per-user folder isolation.
insert into storage.buckets (id, name, public, file_size_limit)
values ('emp-ai-files', 'emp-ai-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "Users can read their own EMP AI files" on storage.objects;
create policy "Users can read their own EMP AI files" on storage.objects
  for select to authenticated
  using (bucket_id = 'emp-ai-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can upload their own EMP AI files" on storage.objects;
create policy "Users can upload their own EMP AI files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'emp-ai-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can delete their own EMP AI files" on storage.objects;
create policy "Users can delete their own EMP AI files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'emp-ai-files' and (storage.foldername(name))[1] = auth.uid()::text);
