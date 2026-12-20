-- Rodada 7: roteiro com local, funcionamento, duração e "Ideias (sem dia)"; hospedagem na viagem.
-- ADITIVA e sem perda: só cria colunas novas e permite dia vazio (item sem dia = ideia). Nada é apagado nem alterado.
-- Pode rodar mais de uma vez. RLS: itinerary_items e trips já têm as políticas dos dois usuários; as colunas novas herdam.

alter table public.itinerary_items
  add column if not exists place_name text,
  add column if not exists place_lat double precision,
  add column if not exists place_lng double precision,
  add column if not exists opening_hours text not null default '',
  add column if not exists open_time time,
  add column if not exists close_time time,
  add column if not exists open_24h boolean not null default false,
  add column if not exists duration_min integer check (duration_min is null or duration_min > 0),
  add column if not exists sort_order integer,           -- ordem manual/por proximidade entre itens sem horário
  add column if not exists seed_key text;                -- chave do item criado automaticamente (seed idempotente)

-- Item sem dia vira "Ideia"
alter table public.itinerary_items alter column day drop not null;

-- seed_key é único por viagem (vários itens sem chave são permitidos)
create unique index if not exists itinerary_items_seed_key_unico
  on public.itinerary_items (trip_id, seed_key) where seed_key is not null;

alter table public.trips
  add column if not exists lodging_name text,
  add column if not exists lodging_address text,
  add column if not exists lodging_lat double precision,
  add column if not exists lodging_lng double precision;
