-- EMP AI workspace: private file library and projects
-- Run once in Supabase Dashboard > SQL Editor.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_created_idx
  on public.projects (user_id, created_at desc);

alter table public.projects enable row level security;
drop policy if exists "Users manage their own projects" on public.projects;
create policy "Users manage their own projects"
  on public.projects for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant select, insert, update, delete on public.projects to authenticated;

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
drop policy if exists "Users manage their own library files" on public.library_files;
create policy "Users manage their own library files"
  on public.library_files for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant select, insert, update, delete on public.library_files to authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values ('emp-ai-files', 'emp-ai-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "Users upload their own EMP AI files" on storage.objects;
create policy "Users upload their own EMP AI files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'emp-ai-files' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users read their own EMP AI files" on storage.objects;
create policy "Users read their own EMP AI files"
  on storage.objects for select to authenticated
  using (bucket_id = 'emp-ai-files' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users delete their own EMP AI files" on storage.objects;
create policy "Users delete their own EMP AI files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'emp-ai-files' and auth.uid()::text = (storage.foldername(name))[1]);
