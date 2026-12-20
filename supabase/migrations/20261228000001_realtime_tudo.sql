-- Tempo real para as duas pessoas: o que um salva aparece para o outro na hora, sem esperar o minuto da sincronização.
-- Idempotente: só adiciona à publicação as tabelas que ainda não estão nela.
do $$
declare t text;
begin
  foreach t in array array['profiles','destinations','trips','expenses','settlements','goals','goal_contributions','price_watches','price_logs','checklist_items','itinerary_items','budgets','budget_items','budget_custom_options','notifications','memories','memory_photos'] loop
    if to_regclass('public.' || t) is not null
       and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
