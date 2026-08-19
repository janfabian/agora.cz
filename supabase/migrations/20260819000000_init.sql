-- Agora MVP — initial schema
-- job_requests: jedna poptávka = foto(y) + AI zadání (+ uživatelská editace).
-- Async job pattern: řádek vzniká se status='pending', Edge Function ho zpracuje.
--
--  status flow:
--    pending ──▶ processing ──▶ done ──▶ (draft ▶ submitted)
--                     └────────▶ error
--
-- RLS: uživatel vidí a mění JEN svoje řádky (auth.uid() = user_id).

create extension if not exists "pgcrypto";

create table if not exists public.job_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  photos       text[] not null default '{}',      -- cesty ve storage bucketu job-photos
  ai_spec      jsonb,                              -- původní AI výstup (NIKDY nepřepisovat)
  edited_spec  jsonb,                              -- uživatelem upravená verze
  status       text not null default 'pending'
               check (status in ('pending','processing','done','error','draft','submitted')),
  error        text,                               -- vyplněno když status='error'
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists job_requests_user_id_created_idx
  on public.job_requests (user_id, created_at desc);

alter table public.job_requests enable row level security;

create policy "own rows: select" on public.job_requests
  for select using (auth.uid() = user_id);
create policy "own rows: insert" on public.job_requests
  for insert with check (auth.uid() = user_id);
create policy "own rows: update" on public.job_requests
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows: delete" on public.job_requests
  for delete using (auth.uid() = user_id);

-- updated_at touch
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists job_requests_touch on public.job_requests;
create trigger job_requests_touch before update on public.job_requests
  for each row execute function public.touch_updated_at();

-- Storage bucket pro fotky (privátní).
insert into storage.buckets (id, name, public)
values ('job-photos', 'job-photos', false)
on conflict (id) do nothing;

-- Storage RLS: uživatel pracuje jen se svojí složkou (prefix = user id).
create policy "own photos: read" on storage.objects
  for select using (bucket_id = 'job-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos: write" on storage.objects
  for insert with check (bucket_id = 'job-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos: delete" on storage.objects
  for delete using (bucket_id = 'job-photos' and (storage.foldername(name))[1] = auth.uid()::text);
