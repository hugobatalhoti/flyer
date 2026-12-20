-- Ajustes de dezembro/2026: coordenadas automáticas, vários orçamentos por viagem,
-- checklist por pessoa e roteiro com horário opcional. Preserva os dados que já existem.

-- 1) Coordenadas: ficam no banco, mas a interface não as pede mais.
--    coords_ok = false enquanto forem provisórias (centro do país) ou ainda não buscadas.
alter table public.destinations add column if not exists coords_ok boolean not null default false;
alter table public.trips add column if not exists coords_ok boolean not null default false;
update public.destinations set coords_ok = true where latitude is not null and longitude is not null;
update public.trips set coords_ok = true where latitude is not null and longitude is not null;

-- 2) Orçamentos (alternativas por viagem) e seus itens
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null,
  includes text[] not null default '{}',
  pros text not null default '',
  cons text not null default '',
  comfort smallint check (comfort between 1 and 5),
  quality smallint check (quality between 1 and 5),
  chosen boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- no máximo um orçamento "escolhido" por viagem
create unique index if not exists budgets_um_escolhido_por_viagem on public.budgets (trip_id) where chosen;

create table if not exists public.budget_items (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets(id) on delete cascade,
  category text not null check (category in ('transporte','hospedagem','alimentacao','passeios','outros')),
  kind text not null default 'outro' check (kind in ('aviao','onibus','carro','hotel','airbnb','pousada','restaurante','passeio','outro')),
  description text not null default '',
  amount numeric(14,2) not null,
  currency text not null default 'BRL' check (currency in ('BRL','USD','EUR','CLP','ARS')),
  exchange_rate numeric(18,8) not null default 1,
  per_person boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists budget_items_budget_idx on public.budget_items (budget_id);
create index if not exists budgets_trip_idx on public.budgets (trip_id);

-- Dados existentes: o orçamento atual de cada viagem vira o primeiro orçamento, já escolhido.
insert into public.budgets (trip_id, name, chosen)
select t.id, 'Orçamento', true from public.trips t
where t.budget > 0 and not exists (select 1 from public.budgets b where b.trip_id = t.id);

insert into public.budget_items (budget_id, category, kind, description, amount, currency, exchange_rate, per_person)
select b.id, 'outros', 'outro', 'Orçamento previsto', t.budget, 'BRL', 1, false
from public.budgets b join public.trips t on t.id = b.trip_id
where b.name = 'Orçamento' and t.budget > 0 and not exists (select 1 from public.budget_items i where i.budget_id = b.id);

-- 3) Checklist: cada item tem dono, criador e quem concluiu. Os atuais passam para o Hugo.
alter table public.checklist_items
  add column if not exists owner text not null default 'hugo' check (owner in ('hugo','cecilia')),
  add column if not exists created_by text not null default 'hugo' check (created_by in ('hugo','cecilia')),
  add column if not exists checked_by text check (checked_by in ('hugo','cecilia')),
  add column if not exists checked_at timestamptz,
  add column if not exists category text check (category in ('documentos','reservas','mala','outros'));
update public.checklist_items set checked_by = 'hugo', checked_at = updated_at where done and checked_by is null;

-- 4) Roteiro: título, horário opcional (HH:MM), local e observações
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'itinerary_items' and column_name = 'text') then
    alter table public.itinerary_items rename column text to title;
  end if;
end $$;
alter table public.itinerary_items
  add column if not exists time text check (time ~ '^\d{2}:\d{2}$'),
  add column if not exists place text not null default '',
  add column if not exists notes text not null default '';

-- updated_at e RLS (só os dois membros) nas tabelas novas
do $$
declare t text;
begin
  foreach t in array array['budgets','budget_items']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists membros_tudo on public.%I', t);
    execute format('create policy membros_tudo on public.%I for all to authenticated using (public.is_member()) with check (public.is_member())', t);
  end loop;
end $$;
