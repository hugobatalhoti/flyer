-- Ordem das metas, escolhida ao arrastar os cards. Só acrescenta um campo: nenhum dado muda.
alter table public.goals add column if not exists sort_order integer;
