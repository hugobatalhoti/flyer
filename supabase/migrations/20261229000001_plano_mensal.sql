-- Plano mensal das metas de viagem: resposta de cada pessoa em cada mês ("Guardei" / "Não guardei")
-- e lembretes no começo e no meio do mês. Rodar ANTES de publicar o app novo.
alter table public.goals add column if not exists monthly_checks jsonb not null default '{}'::jsonb;

-- Custo estimado de cada item do roteiro (por pessoa): ao tirar um item, a meta da viagem diminui
alter table public.itinerary_items add column if not exists cost_info jsonb;

-- Alerta de passagem: máximo de escalas aceito (vazio = tanto faz)
alter table public.price_watches add column if not exists max_stops smallint;

-- Preço de dias próximos aos do alerta, para mostrar o dia mais barato (vazio = as datas do próprio alerta)
alter table public.price_logs add column if not exists departure_on date;
alter table public.price_logs add column if not exists return_on date;

-- Aviso de passagem barata: tipo próprio e um botão só dele em Configurações > Notificações
alter table public.profiles add column if not exists notify_flights boolean not null default true;
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('gasto','meta','viagem','lembrete','sistema','recordacao','passagem'));

-- Textos dos lembretes: iguais aos de src/lib/avisos.ts
-- Mesma conta de src/lib/planoMensal.ts: cada um tem metade da meta e só é lembrado da própria parte
create or replace function public.gerar_lembretes_do_mes() returns integer
language plpgsql security definer set search_path = public as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  mes text := to_char(hoje, 'YYYY-MM');
  slot text := case when extract(day from hoje) >= 15 then 'meio' else 'inicio' end;
  nome_mes text := (array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'])[extract(month from hoje)::int];
  m record; p record; metade numeric; alvo numeric; do_outro numeric; antes numeric; do_mes numeric; meses int; acumulado numeric; parcela numeric; a_guardar numeric; qtd int := 0; linhas int; nome text; reais text;
begin
  for m in
    select g.id, g.title, g.target_amount, g.trip_id, g.monthly_checks, coalesce(g.deadline, t.start_date) as prazo
    from public.goals g left join public.trips t on t.id = g.trip_id
    where g.kind = 'financeira_viagem' and g.status = 'ativa' and g.target_amount > 0
  loop
    if m.prazo is null or hoje > m.prazo then continue; end if;
    meses := (extract(year from m.prazo) - extract(year from hoje)) * 12 + extract(month from m.prazo) - extract(month from hoje) + 1;
    for p in select person from public.profiles where notify_reminders loop
      if m.monthly_checks #> array[mes, p.person] is not null then continue; end if;
      select coalesce(sum(amount) filter (where person <> p.person), 0),
             coalesce(sum(amount) filter (where person = p.person and to_char(contributed_on, 'YYYY-MM') <> mes), 0),
             coalesce(sum(amount) filter (where person = p.person and to_char(contributed_on, 'YYYY-MM') = mes), 0)
        into do_outro, antes, do_mes from public.goal_contributions where goal_id = m.id;
      metade := floor(m.target_amount * 50) / 100; -- o centavo que sobra fica com o Hugo
      if p.person = 'hugo' then metade := m.target_amount - metade; end if;
      alvo := greatest(least(metade, m.target_amount - do_outro), 0);
      acumulado := null;
      select case when value #>> array[p.person, 'status'] = 'nao' then (value #>> array[p.person, 'valor'])::numeric else 0 end
        into acumulado from jsonb_each(m.monthly_checks) where key < mes and value ? p.person order by key desc limit 1;
      acumulado := least(coalesce(acumulado, 0), greatest(alvo - antes, 0));
      parcela := greatest(alvo - antes - acumulado, 0) / meses + acumulado;
      a_guardar := round(least(parcela - do_mes, alvo - antes - do_mes), 2);
      if a_guardar <= 0 then continue; end if;
      nome := regexp_replace(m.title, '^Viagem: ', '');
      reais := 'R$ ' || translate(to_char(a_guardar, 'FM999,999,990.00'), ',.', '.,');
      insert into public.notifications (from_person, to_person, kind, title, message, link, milestone_key)
      values (null, p.person, 'lembrete', case when slot = 'meio' then 'Já guardou em ' || nome_mes || '?' else 'Sua parte de ' || nome_mes end,
              case when slot = 'meio'
                then 'Sua parte para ' || nome || ' é ' || reais || '. Se não der, toque em “Não guardei” e ela passa para o próximo mês.'
                else 'Guarde ' || reais || ' para ' || nome || ' e toque em “Guardei” no app.' end,
              case when m.trip_id is null then '/metas' else '/viagens/' || m.trip_id::text end,
              'mes:' || m.id::text || ':' || mes || ':' || slot)
      on conflict do nothing;
      get diagnostics linhas = row_count;
      qtd := qtd + linhas;
    end loop;
  end loop;
  return qtd;
end $$;
revoke execute on function public.gerar_lembretes_do_mes() from public, anon, authenticated;

-- A função que o agendamento e o app já chamam passa a gerar também os lembretes do mês
create or replace function public.gerar_lembretes() returns integer
language plpgsql security definer set search_path = public as $$
declare t record; p record; dias int; marco int; qtd int := 0; linhas int;
begin
  if auth.uid() is not null and not public.is_member() then raise exception 'sem permissão'; end if;
  for t in select id, name, start_date from public.trips where status <> 'concluida' and start_date > current_date loop
    dias := t.start_date - current_date;
    marco := case when dias > 30 then null when dias > 15 then 30 when dias > 7 then 15 when dias > 1 then 7 else 1 end;
    if marco is null then continue; end if;
    for p in select person from public.profiles where notify_reminders loop
      insert into public.notifications (from_person, to_person, kind, title, message, link, milestone_key)
      values (null, p.person, 'lembrete',
              case when dias = 1 then 'A viagem é amanhã' else 'Faltam ' || dias || ' dias para viajar' end,
              case when dias = 1 then t.name || ' começa amanhã. Confira o checklist e os documentos.'
                else t.name || ' começa em ' || to_char(t.start_date, 'DD/MM/YYYY') || '. ' || case marco when 30 then 'Bom momento para fechar passagem e hospedagem.' when 15 then 'Confira as reservas e o roteiro.' else 'Hora de ver o checklist e arrumar as malas.' end end,
              '/viagens/' || t.id::text, t.id::text || ':' || marco)
      on conflict do nothing;
      get diagnostics linhas = row_count;
      qtd := qtd + linhas;
    end loop;
  end loop;
  return qtd + public.gerar_lembretes_do_mes();
end $$;
grant execute on function public.gerar_lembretes() to authenticated, service_role;
