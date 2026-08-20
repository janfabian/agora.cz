-- Zapne Realtime na job_requests, aby klient dostal změnu stavu (pending →
-- processing → done/error) a hotové ai_spec bez pollingu.
-- RLS se stále uplatní: uživatel dostane jen změny svých řádků.

alter publication supabase_realtime add table public.job_requests;

-- REPLICA IDENTITY FULL → v UPDATE eventu přijdou i staré hodnoty (klient
-- pozná přechod stavu). Bez toho realtime posílá jen změněné sloupce.
alter table public.job_requests replica identity full;
