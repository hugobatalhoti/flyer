-- Rodada 3: meta do casal, cor da pessoa, preferências e lembretes de contagem regressiva.
-- Preserva tudo: metas, aportes e viagens existentes (inclusive a meta de Curitiba) não são tocados.

-- Metas: toda meta é "meta do casal" (o valor por pessoa é só uma forma de digitar: por pessoa x 2)
alter table public.goals add column if not exists scope text not null default 'casal' check (scope in ('casal'));

-- Perfil: cor da pessoa (token do design) e preferência dos lembretes
alter table public.profiles
  add column if not exists notify_reminders boolean not null default true,
  add column if not exists color_key text check (color_key in ('hugo','cecilia'));
update public.profiles set color_key = person where color_key is null;

-- Notificações: tipo, marco da contagem regressiva e remetente opcional (o sistema também envia)
alter table public.notifications
  add column if not exists kind text not null default 'sistema' check (kind in ('gasto','meta','viagem','lembrete','sistema','manual')),
  add column if not exists milestone_key text;
alter table public.notifications alter column from_person drop not null;
update public.notifications set kind = 'manual' where kind = 'sistema' and from_person is not null and milestone_key is null and title like 'Mensagem de %';
-- Chave única: no máximo um lembrete por viagem + marco + pessoa (é isso que torna a função idempotente)
create unique index if not exists notifications_marco_unico on public.notifications (milestone_key, to_person) where milestone_key is not null;

-- Lembretes: faltando 30, 15, 7 e 1 dia para cada viagem futura, para os DOIS usuários.
-- Idempotente (on conflict do nothing) e respeita a preferência notify_reminders de cada pessoa.
-- Se o app ficou sem rodar, vale o menor marco que ainda cobre os dias restantes (um aviso por marco).
create or replace function public.gerar_lembretes() returns integer
language plpgsql security definer set search_path = public as $$
declare t record; p record; dias int; marco int; qtd int := 0; linhas int;
begin
  -- Chamada pelo app: só os dois membros. Pelo agendador (pg_cron/serviço), auth.uid() é nulo e passa.
  if auth.uid() is not null and not public.is_member() then raise exception 'sem permissão'; end if;
  for t in select id, name, start_date from public.trips where status <> 'concluida' and start_date > current_date loop
    dias := t.start_date - current_date;
    marco := case when dias > 30 then null when dias > 15 then 30 when dias > 7 then 15 when dias > 1 then 7 else 1 end;
    -- dias entre 16 e 30 usam o marco 30, entre 8 e 15 usam 15, entre 2 e 7 usam 7 e 1 usa 1
    if marco is null then continue; end if;
    for p in select person from public.profiles where notify_reminders loop
      insert into public.notifications (from_person, to_person, kind, title, message, link, milestone_key)
      values (null, p.person, 'lembrete',
              case when dias = 1 then 'Falta 1 dia para ' || t.name else 'Faltam ' || dias || ' dias para ' || t.name end,
              case when dias = 1 then 'A viagem começa amanhã. Confira o checklist e as reservas.' else 'A viagem começa em ' || to_char(t.start_date, 'DD/MM/YYYY') || '.' end,
              '/viagens/' || t.id::text, t.id::text || ':' || marco)
      on conflict do nothing;
      get diagnostics linhas = row_count;
      qtd := qtd + linhas;
    end loop;
  end loop;
  return qtd;
end $$;
grant execute on function public.gerar_lembretes() to authenticated, service_role;

-- Agendamento diário às 11h UTC (8h em Brasília) com pg_cron, se a extensão estiver disponível no projeto.
-- Se não estiver, o workflow .github/workflows/lembretes.yml faz a mesma chamada todos os dias,
-- e o app também chama a função ao abrir (reforço).
do $$ begin
  begin
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'flyer-lembretes';
    perform cron.schedule('flyer-lembretes', '0 11 * * *', 'select public.gerar_lembretes()');
  exception when others then
    raise notice 'pg_cron indisponível (%). Use o workflow lembretes.yml.', sqlerrm;
  end;
end $$;
