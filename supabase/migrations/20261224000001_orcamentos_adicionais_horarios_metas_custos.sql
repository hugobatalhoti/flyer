-- Rodada 6: custos adicionais e horários nos orçamentos; valor "antes da viagem" e gastos previstos nas metas.
-- ADITIVA e sem perda: só cria colunas novas com padrão vazio. Nenhum valor existente é alterado
-- (o total de cada orçamento continua o mesmo, porque os adicionais começam vazios, e o valor-alvo
-- de cada meta continua o mesmo, porque base_amount recebe exatamente o valor-alvo atual).
-- Pode rodar mais de uma vez. RLS: as tabelas budgets e goals já têm as políticas dos dois usuários; colunas novas herdam.


-- Foto do valor-alvo das metas antes da migração (usada na conferência no fim)
drop table if exists _metas_antes;
create temporary table _metas_antes as
  select id, target_amount from public.goals;
drop table if exists _orcamentos_antes;
create temporary table _orcamentos_antes as
  select id, amount, per_person from public.budgets;

-- Orçamentos: custos adicionais (lista) e horários (objeto)
alter table public.budgets
  add column if not exists extras jsonb not null default '[]'::jsonb,
  add column if not exists schedule jsonb not null default '{}'::jsonb;

-- Metas: valor "antes da viagem" e gastos previstos na viagem
alter table public.goals
  add column if not exists base_amount numeric(14,2),
  add column if not exists planned_costs jsonb not null default '{}'::jsonb;

-- Cada meta existente guarda o valor-alvo atual como "antes da viagem"; estimativas ficam vazias (zero)
update public.goals set base_amount = target_amount where base_amount is null and target_amount is not null;

-- Conferência: se algo mudou, a transação inteira é desfeita
do $$
declare alteradas int; adicionais int;
begin
  select count(*) into alteradas
    from public.goals g join _metas_antes a on a.id = g.id
   where g.target_amount is distinct from a.target_amount;
  if alteradas > 0 then raise exception 'Migração abortada: % meta(s) mudariam de valor-alvo.', alteradas; end if;

  select count(*) into adicionais
    from public.budgets b join _orcamentos_antes a on a.id = b.id
   where b.amount is distinct from a.amount or b.per_person is distinct from a.per_person or b.extras <> '[]'::jsonb;
  if adicionais > 0 then raise exception 'Migração abortada: % orçamento(s) mudariam de total.', adicionais; end if;
end $$;

drop table if exists _metas_antes;
drop table if exists _orcamentos_antes;