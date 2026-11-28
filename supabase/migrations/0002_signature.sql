-- Creator signature (logo + social handle) shown on generated carousels.
-- Run this in the Supabase SQL editor if your project was created before it existed.
alter table public.profiles add column if not exists signature jsonb;
