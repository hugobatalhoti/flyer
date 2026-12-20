-- Rodada 5: estado (UF) dos destinos do Brasil e checklist gerado a partir do catálogo.
-- Preserva todos os dados existentes. Pode rodar mais de uma vez.
-- A visualização "Galeria" só existia no app (preferência salva no aparelho): não há nada dela no banco para remover.

-- 1) Estado (UF) dos destinos do Brasil
alter table public.destinations add column if not exists state_code text check (state_code is null or state_code ~ '^[A-Z]{2}$');
update public.destinations set state_code = case lower(place)
    when 'bonito' then 'MS' when 'curitiba' then 'PR' when 'paraty' then 'RJ' when 'gramado' then 'RS' when 'são luís (maranhão)' then 'MA'
    when 'rio de janeiro' then 'RJ' when 'são paulo' then 'SP' when 'salvador' then 'BA' when 'florianópolis' then 'SC' when 'foz do iguaçu' then 'PR' end
  where country_code = 'BR' and state_code is null;

-- 2) Checklist: chave do item no catálogo (única por viagem e pessoa) e marca de "lista já gerada" na viagem
alter table public.checklist_items add column if not exists catalog_key text;
alter table public.trips add column if not exists checklist_seeded boolean not null default false;
create unique index if not exists checklist_items_catalogo_unico on public.checklist_items (trip_id, owner, catalog_key);

-- 3) Geração idempotente da lista de cada pessoa. O app faz o mesmo na primeira abertura do checklist da viagem;
--    esta função serve para gerar no servidor. Itens existentes com o mesmo nome só ganham a chave (nada é duplicado nem apagado),
--    itens "só internacional" ficam de fora quando o país da viagem é o Brasil, e itens removidos depois não voltam
--    (a viagem fica marcada como gerada).
create or replace function public.gerar_checklist(p_trip uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare v_pais text; v_gerado boolean; c record; dono text; existente uuid; qtd int := 0;
begin
  if auth.uid() is not null and not public.is_member() then raise exception 'sem permissão'; end if;
  select country_code, checklist_seeded into v_pais, v_gerado from public.trips where id = p_trip;
  if v_pais is null or v_gerado then return 0; end if;
  for c in select * from (values
    ('documentos:rg-ou-cnh', 'RG ou CNH', 'documentos', false), ('documentos:passaporte', 'Passaporte', 'documentos', true),
    ('documentos:passagens-e-reservas', 'Passagens e reservas', 'documentos', false), ('documentos:seguro-viagem', 'Seguro viagem', 'documentos', false),
    ('documentos:cartoes-e-dinheiro-em-especie', 'Cartões e dinheiro em espécie', 'documentos', false), ('documentos:contatos-de-emergencia', 'Contatos de emergência', 'documentos', false),
    ('roupas:roupas-intimas-e-meias', 'Roupas íntimas e meias', 'roupas', false), ('roupas:camisetas', 'Camisetas', 'roupas', false),
    ('roupas:calcas-ou-bermudas', 'Calças ou bermudas', 'roupas', false), ('roupas:casaco-ou-jaqueta', 'Casaco ou jaqueta', 'roupas', false),
    ('roupas:roupa-de-dormir', 'Roupa de dormir', 'roupas', false), ('roupas:roupa-de-banho', 'Roupa de banho', 'roupas', false), ('roupas:tenis-e-chinelo', 'Tênis e chinelo', 'roupas', false),
    ('higiene:escova-e-pasta-de-dente', 'Escova e pasta de dente', 'higiene', false), ('higiene:desodorante', 'Desodorante', 'higiene', false),
    ('higiene:shampoo-e-sabonete', 'Shampoo e sabonete', 'higiene', false), ('higiene:protetor-solar', 'Protetor solar', 'higiene', false), ('higiene:repelente', 'Repelente', 'higiene', false),
    ('higiene:remedios-de-uso-continuo-e-basicos', 'Remédios de uso contínuo e básicos', 'higiene', false), ('higiene:kit-de-primeiros-socorros', 'Kit de primeiros socorros', 'higiene', false),
    ('eletronicos:celular-e-carregador', 'Celular e carregador', 'eletronicos', false), ('eletronicos:power-bank-so-na-mala-de-mao', 'Power bank (só na mala de mão)', 'eletronicos', false),
    ('eletronicos:fone-de-ouvido', 'Fone de ouvido', 'eletronicos', false), ('eletronicos:adaptador-de-tomada', 'Adaptador de tomada', 'eletronicos', true), ('eletronicos:camera-ou-gopro', 'Câmera ou GoPro', 'eletronicos', false),
    ('conforto:garrafa-de-agua-e-lanches', 'Garrafa de água e lanches', 'conforto', false), ('conforto:mochila-de-passeio', 'Mochila de passeio', 'conforto', false),
    ('conforto:travesseiro-de-pescoco', 'Travesseiro de pescoço', 'conforto', false), ('conforto:oculos-de-sol-e-bone', 'Óculos de sol e boné', 'conforto', false), ('conforto:sacola-para-roupa-suja', 'Sacola para roupa suja', 'conforto', false),
    ('antes:fazer-check-in-online', 'Fazer check-in online', 'antes', false), ('antes:baixar-mapas-offline', 'Baixar mapas offline', 'antes', false),
    ('antes:chip-ou-esim', 'Chip ou eSIM', 'antes', true), ('antes:combinar-o-cuidado-de-pets-e-plantas', 'Combinar o cuidado de pets e plantas', 'antes', false)
  ) as t(chave, nome, categoria, internacional) loop
    continue when c.internacional and upper(v_pais) = 'BR';
    foreach dono in array array['hugo','cecilia'] loop
      continue when exists (select 1 from public.checklist_items where trip_id = p_trip and owner = dono and catalog_key = c.chave);
      select id into existente from public.checklist_items
        where trip_id = p_trip and owner = dono and catalog_key is null
          and lower(trim(regexp_replace(text, '\(.*?\)', '', 'g'))) = lower(trim(regexp_replace(c.nome, '\(.*?\)', '', 'g'))) limit 1;
      if existente is not null then
        update public.checklist_items set catalog_key = c.chave, category = c.categoria where id = existente;
      else
        insert into public.checklist_items (trip_id, text, owner, created_by, category, catalog_key) values (p_trip, c.nome, dono, dono, c.categoria, c.chave);
        qtd := qtd + 1;
      end if;
    end loop;
  end loop;
  update public.trips set checklist_seeded = true where id = p_trip;
  return qtd;
end $$;
revoke all on function public.gerar_checklist(uuid) from public, anon;
grant execute on function public.gerar_checklist(uuid) to authenticated;

-- 4) RLS: as tabelas já têm "membros leem e editam" (só os dois usuários); as colunas novas herdam essas regras.
