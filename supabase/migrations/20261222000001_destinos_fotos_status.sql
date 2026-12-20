-- Rodada 4: fotos dos destinos, status automático do destino e fim das mensagens manuais.
-- Preserva todos os dados existentes. Pode rodar mais de uma vez.

-- 1) Capa dos destinos (a busca automática na Wikipédia é feita pelo app, em segundo plano)
alter table public.destinations
  add column if not exists cover_url text,
  add column if not exists cover_source text check (cover_source in ('wikipedia','upload','link','nenhuma')),
  add column if not exists cover_attribution text,
  add column if not exists status_anterior text check (status_anterior in ('sonho','planejando','reservado','visitado'));

-- 2) Bucket "destinos" (leitura pública das fotos; envio, troca e remoção só dos dois usuários)
insert into storage.buckets (id, name, public) values ('destinos', 'destinos', true) on conflict (id) do nothing;
drop policy if exists "membros enviam destinos" on storage.objects;
drop policy if exists "membros editam destinos" on storage.objects;
drop policy if exists "membros apagam destinos" on storage.objects;
create policy "membros enviam destinos" on storage.objects for insert to authenticated with check (bucket_id = 'destinos' and public.is_member());
create policy "membros editam destinos" on storage.objects for update to authenticated using (bucket_id = 'destinos' and public.is_member());
create policy "membros apagam destinos" on storage.objects for delete to authenticated using (bucket_id = 'destinos' and public.is_member());

-- 3) Status automático do destino, a partir das viagens ligadas a ele (mesma regra do app):
--    viagem criada -> "planejando"; viagem concluída (marcada ou com data final passada) -> "visitado";
--    viagem excluída ou reaberta -> volta ao status anterior. Idempotente.
create or replace function public.sincronizar_status_destinos() returns integer
language plpgsql security definer set search_path = public as $$
declare d record; ligadas int; concluidas int; qtd int := 0;
begin
  if auth.uid() is not null and not public.is_member() then raise exception 'sem permissão'; end if;
  for d in select id, status, status_anterior from public.destinations loop
    select count(*), count(*) filter (where status = 'concluida' or end_date < current_date)
      into ligadas, concluidas from public.trips where destination_id = d.id;
    if concluidas > 0 then
      if d.status <> 'visitado' then
        update public.destinations set status = 'visitado', status_anterior = coalesce(d.status_anterior, d.status) where id = d.id; qtd := qtd + 1;
      end if;
    elsif ligadas > 0 then
      if d.status = 'sonho' then
        update public.destinations set status = 'planejando', status_anterior = coalesce(d.status_anterior, 'sonho') where id = d.id; qtd := qtd + 1;
      elsif d.status = 'visitado' and d.status_anterior is not null then
        update public.destinations set status = case when d.status_anterior = 'sonho' then 'planejando' else d.status_anterior end where id = d.id; qtd := qtd + 1;
      end if;
    elsif d.status_anterior is not null then
      update public.destinations set status = d.status_anterior, status_anterior = null where id = d.id; qtd := qtd + 1;
    end if;
  end loop;
  return qtd;
end $$;
grant execute on function public.sincronizar_status_destinos() to authenticated, service_role;

create or replace function public.trg_trips_sincronizar_destinos() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.sincronizar_status_destinos(); return null; end $$;
drop trigger if exists sincronizar_destinos on public.trips;
create trigger sincronizar_destinos after insert or update or delete on public.trips
  for each statement execute function public.trg_trips_sincronizar_destinos();

-- 4) Fim das mensagens manuais: as já enviadas viram avisos comuns (nada é apagado) e o tipo "manual" deixa de existir
update public.notifications set kind = 'sistema' where kind = 'manual';
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('gasto','meta','viagem','lembrete','sistema'));

-- 5) Cores de Hugo e Cecília (azul e violeta) são tokens de CSS (index.css); no banco só existe a chave da cor
--    (profiles.color_key = 'hugo' ou 'cecilia'), que continua valendo. Não há dado a migrar.

-- Aplica a regra uma vez ao rodar a migration
select public.sincronizar_status_destinos();
