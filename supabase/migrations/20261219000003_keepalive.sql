-- Consulta leve usada pela Action "keepalive" (evita a pausa do plano gratuito).
create or replace function public.keepalive() returns integer
language sql stable security definer set search_path = public as $$ select 1 $$;
grant execute on function public.keepalive() to anon;
