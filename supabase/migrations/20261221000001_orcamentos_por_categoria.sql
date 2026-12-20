-- Rodada 3: orçamentos por categoria (hospedagem, passagem, pacote).
-- NADA é apagado: cada orçamento antigo vira um ou mais orçamentos novos com os mesmos valores, nome e observações.
-- A tabela budget_items continua existindo (sem uso), como cópia de segurança dos itens antigos.
-- Pode rodar mais de uma vez: só mexe em orçamentos que ainda não têm categoria.

-- 1) Colunas novas
alter table public.budgets
  add column if not exists category text check (category in ('hospedagem','passagem','pacote')),
  add column if not exists kind text not null default '',
  add column if not exists amount numeric(14,2) not null default 0,
  add column if not exists currency text not null default 'BRL' check (currency in ('BRL','USD','EUR','CLP','ARS')),
  add column if not exists exchange_rate numeric(18,8) not null default 1,
  add column if not exists per_person boolean not null default false,
  add column if not exists link text not null default '',
  add column if not exists notes text not null default '';

-- 2) Prós e contras passam de texto para lista (separados por ; ou quebra de linha)
-- função auxiliar temporária (o Postgres não aceita subconsulta dentro do USING)
create or replace function public._flyer_split_lista(t text) returns text[] language sql immutable as $f$
  select case when btrim(coalesce(t, '')) = '' then '{}'::text[]
    else array(select btrim(x) from unnest(regexp_split_to_array(t, '[;\n]+')) x where btrim(x) <> '') end
$f$;
do $$ begin
  if (select data_type from information_schema.columns where table_schema = 'public' and table_name = 'budgets' and column_name = 'pros') = 'text' then
    alter table public.budgets alter column pros drop default, alter column cons drop default;
    alter table public.budgets
      alter column pros type text[] using public._flyer_split_lista(pros),
      alter column cons type text[] using public._flyer_split_lista(cons);
    alter table public.budgets alter column pros set default '{}', alter column cons set default '{}';
  end if;
end $$;

drop function if exists public._flyer_split_lista(text);

-- 3) Nota de qualidade de 0 a 10 (passo 0,5). A antiga ia de 1 a 5: é multiplicada por 2 na migração abaixo.
alter table public.budgets drop constraint if exists budgets_quality_check;
alter table public.budgets alter column quality type numeric(3,1) using quality::numeric;
alter table public.budgets drop constraint if exists budgets_quality_0_10;
alter table public.budgets add constraint budgets_quality_0_10 check (quality is null or (quality between 0 and 10));
alter table public.budgets alter column comfort drop not null; -- "conforto" saiu da tela; a coluna fica só como histórico

-- 4) Escolha: antes era 1 por viagem; agora é 1 por viagem em CADA categoria de hospedagem e passagem (pacotes: vários)
drop index if exists public.budgets_um_escolhido_por_viagem;

-- 5) Migração dos orçamentos antigos, preservando valores
--    hospedagem -> Hospedagem | transporte -> Passagem | alimentação, passeios e outros -> Pacotes
--    O primeiro grupo reaproveita a linha existente (mesmo id); os demais viram linhas novas.
--    Inclusos, prós, contras e nota ficam no primeiro grupo. O total de cada grupo é a soma dos itens em reais.
do $$
declare b record; g record; primeiro boolean; qtd int; nome_base text;
begin
  for b in select * from public.budgets where category is null order by created_at loop
    primeiro := true;
    select count(distinct case i.category when 'hospedagem' then 'hospedagem' when 'transporte' then 'passagem' else 'pacote' end)
      into qtd from public.budget_items i where i.budget_id = b.id;
    nome_base := b.name;

    for g in
      select cat,
             round(sum(valor), 2) as total,
             min(tipo) as tipo
      from (
        select case i.category when 'hospedagem' then 'hospedagem' when 'transporte' then 'passagem' else 'pacote' end as cat,
               i.amount * (case when i.currency = 'BRL' then 1 else i.exchange_rate end) * (case when i.per_person then 2 else 1 end) as valor,
               case when i.category in ('alimentacao','passeios','outros') then null else case i.kind
                 when 'aviao' then 'Avião' when 'onibus' then 'Ônibus' when 'carro' then 'Carro alugado' when 'hotel' then 'Hotel'
                 when 'airbnb' then 'Airbnb ou apartamento' when 'pousada' then 'Pousada' else null end end as tipo
        from public.budget_items i where i.budget_id = b.id
      ) s
      group by cat
      order by array_position(array['hospedagem','passagem','pacote'], cat)
    loop
      if primeiro then
        update public.budgets set
          category = g.cat,
          name = case when qtd > 1 then b.name || ' · ' || initcap(case g.cat when 'pacote' then 'pacotes' else g.cat end) else b.name end,
          kind = coalesce(g.tipo, case g.cat when 'hospedagem' then 'Hotel' when 'passagem' then 'Avião' else 'Pacote completo da viagem' end),
          amount = g.total, currency = 'BRL', exchange_rate = 1, per_person = false,
          quality = case when b.quality is null then null else least(10, b.quality * 2) end,
          notes = 'Migrado do orçamento “' || nome_base || '”.'
        where id = b.id;
        primeiro := false;
      else
        insert into public.budgets (trip_id, name, category, kind, amount, currency, exchange_rate, per_person, includes, pros, cons, notes, chosen)
        values (b.trip_id, b.name || ' · ' || initcap(case g.cat when 'pacote' then 'pacotes' else g.cat end), g.cat,
                coalesce(g.tipo, case g.cat when 'hospedagem' then 'Hotel' when 'passagem' then 'Avião' else 'Pacote completo da viagem' end),
                g.total, 'BRL', 1, false, '{}', '{}', '{}', 'Migrado do orçamento “' || nome_base || '”.', b.chosen);
      end if;
    end loop;

    -- Orçamento sem itens: vira um pacote com o orçamento previsto da própria viagem
    if primeiro then
      update public.budgets set category = 'pacote', kind = 'Pacote completo da viagem',
        amount = coalesce((select t.budget from public.trips t where t.id = b.trip_id), 0), quality = case when b.quality is null then null else least(10, b.quality * 2) end
      where id = b.id;
    end if;
  end loop;
end $$;

-- Viagens com orçamento previsto mas sem nenhum orçamento: cria o pacote já escolhido (nada some)
insert into public.budgets (trip_id, name, category, kind, amount, chosen)
select t.id, 'Orçamento', 'pacote', 'Pacote completo da viagem', t.budget, true
from public.trips t where t.budget > 0 and not exists (select 1 from public.budgets b where b.trip_id = t.id);

alter table public.budgets alter column category set not null;
create unique index if not exists budgets_um_escolhido_por_categoria on public.budgets (trip_id, category) where chosen and category in ('hospedagem','passagem');
create index if not exists budgets_trip_categoria_idx on public.budgets (trip_id, category);

-- 6) Opções salvas pelas pessoas ("Adicionar outro" vira chip reutilizável, visível aos dois)
create table if not exists public.budget_custom_options (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('hospedagem','passagem','pacote')),
  kind text,
  field text not null check (field in ('includes','pros','cons')),
  label text not null check (char_length(btrim(label)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists budget_custom_options_unica on public.budget_custom_options (category, coalesce(kind, ''), field, lower(label));

drop trigger if exists set_updated_at on public.budget_custom_options;
create trigger set_updated_at before update on public.budget_custom_options for each row execute function public.set_updated_at();
alter table public.budget_custom_options enable row level security;
drop policy if exists membros_tudo on public.budget_custom_options;
create policy membros_tudo on public.budget_custom_options for all to authenticated using (public.is_member()) with check (public.is_member());

-- 7) Checklist: categorias do catálogo
alter table public.checklist_items drop constraint if exists checklist_items_category_check;
alter table public.checklist_items add constraint checklist_items_category_check
  check (category is null or category in ('documentos','roupas','higiene','eletronicos','conforto','antes','reservas','mala','outros'));
