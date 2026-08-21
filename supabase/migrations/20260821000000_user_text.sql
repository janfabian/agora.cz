-- Krátký popis zakázky vlastními slovy uživatele, pořízený spolu s fotkou.
-- Jde do modelu jako NEOVĚŘENÝ kontext (ne fakt) a drží se pro měření kvality.
alter table public.job_requests add column if not exists user_text text;
