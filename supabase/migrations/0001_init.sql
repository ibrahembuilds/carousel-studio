-- Carousel Studio — initial schema
-- Run this in the Supabase SQL editor (or `supabase db push`).

-- ============ profiles ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- auto-create a profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ projects (carousels) ============
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled carousel',
  platform text not null default 'instagram',
  width int not null default 1080,
  height int not null default 1350,
  template_id text,
  data jsonb not null default '{"slides": []}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_idx on public.projects (user_id, updated_at desc);
alter table public.projects enable row level security;
create policy "projects_all_own" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ templates (community/user templates; starter templates ship in code) ============
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'general',
  platform text not null default 'instagram',
  width int not null default 1080,
  height int not null default 1350,
  data jsonb not null,
  is_public boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.templates enable row level security;
create policy "templates_select_public_or_own" on public.templates
  for select using (is_public or auth.uid() = created_by);
create policy "templates_insert_own" on public.templates
  for insert with check (auth.uid() = created_by);
create policy "templates_update_own" on public.templates
  for update using (auth.uid() = created_by) with check (auth.uid() = created_by);
create policy "templates_delete_own" on public.templates
  for delete using (auth.uid() = created_by);

-- ============ brand kits ============
create table if not exists public.brand_kits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My brand',
  colors jsonb not null default '["#6366f1", "#0f172a", "#f8fafc"]'::jsonb,
  fonts jsonb not null default '{"heading": "Inter", "body": "Inter"}'::jsonb,
  logo_url text,
  voice text,
  created_at timestamptz not null default now()
);
alter table public.brand_kits enable row level security;
create policy "brand_kits_all_own" on public.brand_kits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ model routing (per-user overrides; defaults live in code) ============
create table if not exists public.model_routing (
  user_id uuid not null references auth.users(id) on delete cascade,
  task text not null check (task in ('write', 'research', 'image', 'edit')),
  model text not null,
  primary key (user_id, task)
);
alter table public.model_routing enable row level security;
create policy "model_routing_all_own" on public.model_routing
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ generations (AI call log, feeds analytics) ============
create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task text not null,
  model text not null,
  status text not null default 'success',
  prompt_tokens int,
  completion_tokens int,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists generations_user_idx on public.generations (user_id, created_at desc);
alter table public.generations enable row level security;
create policy "generations_all_own" on public.generations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ scheduled posts (publishing stub) ============
create table if not exists public.scheduled_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  platforms text[] not null default '{}',
  caption text,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled',
  created_at timestamptz not null default now()
);
alter table public.scheduled_posts enable row level security;
create policy "scheduled_posts_all_own" on public.scheduled_posts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ storage buckets ============
insert into storage.buckets (id, name, public)
values ('brand-assets', 'brand-assets', true), ('generated-images', 'generated-images', true)
on conflict (id) do nothing;

-- authenticated users can manage files inside their own folder: <uid>/...
create policy "storage_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('brand-assets', 'generated-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "storage_update_own_folder" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('brand-assets', 'generated-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "storage_delete_own_folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('brand-assets', 'generated-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "storage_read_public_buckets" on storage.objects
  for select using (bucket_id in ('brand-assets', 'generated-images'));
