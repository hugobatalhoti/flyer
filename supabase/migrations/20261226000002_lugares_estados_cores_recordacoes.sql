-- Rodada 9: padroniza o nome dos lugares ("Cidade, UF"), amplia as cores das capas dos livros de Recordações.
-- Não apaga nada: só tira sufixos entre parênteses dos nomes e preenche o estado (UF) que faltava. Pode rodar mais de uma vez.

-- 1) Cores das capas: as novas, mantendo as antigas (livros já existentes continuam com a cor que têm)
alter table public.memories drop constraint if exists memories_color_check;
alter table public.memories add constraint memories_color_check check (color in ('branco','cinza_claro','cinza','grafite','preto','aqua','azul_acinzentado','verde_salvia','rosa_antigo','lilas','vinho','verde','azul','mostarda','ameixa'));

-- 2) Estado (UF) dos destinos do Brasil que não têm: primeiro pelo que estava entre parênteses ("São Luís (Maranhão)"), depois pelo catálogo de cidades
drop table if exists _estados, _catalogo;
create temporary table _estados (uf text, nome text);
insert into _estados values ('AC','Acre'), ('AL','Alagoas'), ('AP','Amapá'), ('AM','Amazonas'), ('BA','Bahia'), ('CE','Ceará'), ('DF','Distrito Federal'), ('ES','Espírito Santo'), ('GO','Goiás'), ('MA','Maranhão'), ('MT','Mato Grosso'), ('MS','Mato Grosso do Sul'), ('MG','Minas Gerais'), ('PA','Pará'), ('PB','Paraíba'), ('PR','Paraná'), ('PE','Pernambuco'), ('PI','Piauí'), ('RJ','Rio de Janeiro'), ('RN','Rio Grande do Norte'), ('RS','Rio Grande do Sul'), ('RO','Rondônia'), ('RR','Roraima'), ('SC','Santa Catarina'), ('SP','São Paulo'), ('SE','Sergipe'), ('TO','Tocantins');
create temporary table _catalogo (nome text, uf text);
insert into _catalogo values ('Gramado','RS'), ('Canela','RS'), ('Bento Gonçalves','RS'), ('Porto Alegre','RS'), ('Florianópolis','SC'), ('Bombinhas','SC'), ('Balneário Camboriú','SC'), ('Urubici','SC'), ('Blumenau','SC'), ('Curitiba','PR'), ('Foz do Iguaçu','PR'), ('Paranaguá','PR'), ('Morretes','PR'), ('Ilha do Mel','PR'), ('Rio de Janeiro','RJ'), ('Paraty','RJ'), ('Búzios','RJ'), ('Arraial do Cabo','RJ'), ('Ilha Grande','RJ'), ('Petrópolis','RJ'), ('São Paulo','SP'), ('Ubatuba','SP'), ('Ilhabela','SP'), ('Campos do Jordão','SP'), ('Belo Horizonte','MG'), ('Ouro Preto','MG'), ('Tiradentes','MG'), ('Capitólio','MG'), ('Inhotim','MG'), ('Vitória','ES'), ('Guarapari','ES'), ('Bonito','MS'), ('Pantanal','MS'), ('Brasília','DF'), ('Alto Paraíso de Goiás','GO'), ('Pirenópolis','GO'), ('Caldas Novas','GO'), ('Chapada dos Guimarães','MT'), ('Salvador','BA'), ('Porto Seguro','BA'), ('Trancoso','BA'), ('Morro de São Paulo','BA'), ('Lençóis','BA'), ('Itacaré','BA'), ('Maraú','BA'), ('Praia do Forte','BA'), ('Maceió','AL'), ('Maragogi','AL'), ('São Miguel dos Milagres','AL'), ('Recife','PE'), ('Porto de Galinhas','PE'), ('Olinda','PE'), ('Fernando de Noronha','PE'), ('Fortaleza','CE'), ('Jericoacoara','CE'), ('Canoa Quebrada','CE'), ('Natal','RN'), ('Pipa','RN'), ('João Pessoa','PB'), ('Aracaju','SE'), ('São Luís','MA'), ('Barreirinha','MA'), ('Lençóis Maranhenses','MA'), ('Parnaíba','PI'), ('Manaus','AM'), ('Belém','PA'), ('Alter do Chão','PA'), ('Jalapão','TO');

update public.destinations d set state_code = e.uf
  from _estados e
  where d.country_code = 'BR' and (d.state_code is null or d.state_code = '')
    and lower(trim((regexp_match(d.place, '\(([^)]*)\)'))[1])) in (lower(e.nome), lower(e.uf))
    and lower(trim((regexp_match(d.place, '\(([^)]*)\)'))[1])) is not null;

update public.destinations d set state_code = c.uf
  from _catalogo c
  where d.country_code = 'BR' and (d.state_code is null or d.state_code = '')
    and lower(trim(regexp_replace(d.place, '\s*\([^)]*\)', '', 'g'))) = lower(c.nome);

-- 3) Nomes sem sufixo entre parênteses (destinos e viagens)
update public.destinations set place = trim(regexp_replace(regexp_replace(place, '\s*\([^)]*\)', ' ', 'g'), '\s+', ' ', 'g')) where place ~ '\(';
update public.trips set place = trim(regexp_replace(regexp_replace(place, '\s*\([^)]*\)', ' ', 'g'), '\s+', ' ', 'g')) where place ~ '\(';
-- (o que ainda ficar sem UF o app completa sozinho, pelo polígono dos estados, ao abrir)
drop table if exists _estados, _catalogo;
