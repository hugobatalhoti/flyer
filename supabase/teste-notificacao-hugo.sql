-- Notificação de teste SÓ para o Hugo. Rode no SQL Editor do Supabase.
-- Os dias são calculados na hora, a partir da data da viagem a Curitiba cadastrada (não é um número fixo).
insert into public.notifications (from_person, to_person, kind, title, message, link)
select 'hugo', 'hugo', 'sistema', 'Teste de notificação',
       'Isso é um teste. Faltam ' || (t.start_date - current_date) || ' dias para a viagem a Curitiba.',
       '/viagens/' || t.id
from public.trips t
where t.name ilike 'Curitiba%'
order by t.start_date desc
limit 1;
