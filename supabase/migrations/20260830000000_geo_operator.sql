-- Geodata + operátorský přístup.
--
--  job_requests: přidá nullable lat/lng (zaokrouhlené ~street level na klientu).
--  profiles(user_id, is_operator): kdo je operátor. is_operator NELZE nastavit
--    uživatelem — profiles má RLS jen SELECT-own, žádný insert/update policy →
--    flag jde nastavit VÝHRADNĚ přes service-role SQL (viz README níže).
--  is_operator() SECURITY DEFINER: bezpečná kontrola bez RLS rekurze.
--  RLS: operátor SMÍ číst VŠECHNY job_requests (FOR SELECT), NE mutovat cizí.

-- geo sloupce (nullable — poloha je best-effort, nesmí blokovat poptávku)
alter table public.job_requests add column if not exists lat double precision;
alter table public.job_requests add column if not exists lng double precision;

-- profiles: drží operátorský příznak
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_operator boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Uživatel smí ČÍST jen svůj profil. ŽÁDNÝ insert/update policy →
-- is_operator nelze změnit z klienta (obrana proti self-promote). Flag se
-- nastavuje jen service-rolem: update profiles set is_operator=true where user_id='…';
create policy "own profile: select" on public.profiles
  for select using (auth.uid() = user_id);

-- Bezpečná kontrola operátora (SECURITY DEFINER obejde RLS profiles bez rekurze).
create or replace function public.is_operator()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select is_operator from public.profiles where user_id = auth.uid()), false);
$$;

-- Operátor smí ČÍST všechny poptávky. Jen FOR SELECT — nikdy nemutuje cizí řádky.
-- (RLS policies se OR-ují: řádek je vidět, když je vlastní NEBO je volající operátor.)
create policy "operator reads all job_requests" on public.job_requests
  for select using (public.is_operator());

-- Operátor smí číst i fotky (aby u poptávky viděl snímek při rozdělování).
create policy "operator reads job photos" on storage.objects
  for select using (bucket_id = 'job-photos' and public.is_operator());
