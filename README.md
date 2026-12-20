# Flyer — viagens a dois

PWA de viagens para duas pessoas: destinos, viagens, gastos com acerto de contas, metas, alertas de passagem e um mapa das viagens feitas. Tudo em português, valores em R$ por padrão, funciona offline e é 100% gratuito.

## Rodar no seu computador

```bash
npm install
npm run dev          # abre em http://localhost:5173
```

Sem configurar nada, o app roda em **modo local**: sem login, com os dados guardados só no navegador. Serve para testar.

Outros comandos: `npm test`, `npm run lint`, `npm run build`, `npm run check:contrast` (confere o contraste WCAG AA nos dois temas).

## Conectar ao Supabase (para compartilhar com a Cecília)

1. Crie uma conta gratuita em <https://supabase.com> e um projeto novo (plano Free, região **South America (São Paulo)**).
2. No painel: **SQL Editor** → cole e rode, na ordem, **os oito arquivos** de `supabase/migrations/` (`…0001_schema`, `…0002_seed_destinos`, `…0003_keepalive`, `20261220000001_orcamentos_checklist_roteiro`, `20261220000002_notificacoes_perfil_avatars`, `20261221000001_orcamentos_por_categoria`, `20261221000002_metas_cores_lembretes`, `20261222000001_destinos_fotos_status`). Eles já criam os buckets `receipts` (privado) e `avatars` (fotos de perfil) e ligam o Realtime das notificações.
3. **Project Settings → API**: copie a *Project URL* e a chave *anon public*.
4. Copie `.env.example` para `.env.local` e preencha as duas variáveis. **Nunca use a chave `service_role`**; só a `anon` vai para o app.
5. **Authentication → Users → Add user** (marque *Auto Confirm*): crie **primeiro o seu** usuário e **depois o da Cecília**. O primeiro vira "Hugo" e o segundo "Cecília" automaticamente.
6. **Authentication → Sign In / Providers → Email**: desligue **Allow new users to sign up**. Assim ninguém mais consegue criar conta.

As regras de segurança (RLS) deixam só esses dois usuários lerem e gravarem. Fotos de comprovantes ficam num bucket privado.

## Publicar no GitHub Pages

1. Crie um repositório **público** no GitHub (necessário para Pages gratuito) e envie o código para a branch `main`.
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions → New repository secret**: crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os mesmos valores do `.env.local`. A anon key é pública por natureza; a segurança vem das regras RLS.
4. Cada push na `main` roda lint, testes, contraste e publica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

A Action `keepalive` faz uma consulta leve ao Supabase duas vezes por semana, para o projeto gratuito não ser pausado por inatividade. Ela usa os mesmos dois Secrets.

## Adicionar a Cecília depois

Em **Authentication → Users → Add user**, crie o e-mail dela (se ainda não existir). Ela abre o link do app e entra com e-mail e senha. Os nomes podem ser ajustados em **Configurações**.

## Como funciona offline

Gastos e aportes lançados sem internet ficam numa fila no aparelho (IndexedDB) e sobem sozinhos quando a conexão volta. Um indicador no topo mostra quantos itens estão pendentes.

## Tecnologias

Vite, React, TypeScript, Tailwind, shadcn/ui (new-york), Recharts, d3-geo + d3-zoom (mapa), PWA (vite-plugin-pwa), Supabase (Auth, Postgres, Storage). Cotações pela API gratuita fawazahmed0/currency-api; busca de lugares pelo Nominatim, só quando você clica em "Buscar".

## O que mudou na versão de dezembro/2026

- **Navegação:** Sidebar do shadcn (recolhível no desktop, em Sheet no celular), header com breadcrumb, pesquisa (Ctrl/Cmd + K), atualizar, notificações e perfil.
- **Destinos e viagens:** sem campos de latitude/longitude. As coordenadas são buscadas sozinhas em segundo plano (Nominatim, no máximo 1 consulta por segundo); se falhar, usa o centro do país e tenta de novo ao abrir o app ou clicar em atualizar.
- **Viagem:** meta fixa no topo (com histórico de aportes), período em um único seletor (clique, clique ou arraste), roteiro só com os dias da viagem e horário opcional, checklist por pessoa e vários orçamentos com comparação lado a lado.
- **Menu ⋯ da viagem:** edita e exclui (a exclusão lista o que será apagado junto e pede confirmação).
- **Mapa:** países em polígonos (Natural Earth 50 m), com marcadores no mesmo grupo SVG e no mesmo zoom da terra.
- **Notificações:** gastos, valores guardados e mudanças de viagem avisam o outro, respeitando as preferências do perfil; em tempo real com o Supabase Realtime.
- **Modo discreto:** troca os valores em R$ por "R$ •,••" (menu do perfil ou Configurações).
- **Fotos de perfil:** reduzidas para 256 px no navegador e guardadas no bucket `avatars`.

Depois de aplicar as migrations novas num projeto que já existia, nada se perde: os checklists atuais ficam com o Hugo e o orçamento de cada viagem vira o primeiro orçamento, já escolhido.

## Rodada 3 (ajustes de dezembro/2026)

**Migrations novas** (rode no SQL Editor do Supabase, em ordem, depois das cinco que já existem):
1. `20261221000001_orcamentos_por_categoria.sql`
2. `20261221000002_metas_cores_lembretes.sql`

**Nada é apagado.** Metas, aportes, viagens, gastos e orçamentos continuam como estão.

### Como os orçamentos antigos foram migrados
Cada orçamento antigo vira orçamentos por categoria, com o mesmo nome e os mesmos valores (a mesma regra roda no modo local):
- itens de **hospedagem** → orçamento **Hospedagem**; itens de **transporte** → **Passagem**; alimentação, passeios e outros → **Pacotes**;
- o primeiro grupo reaproveita a linha que já existia; os demais viram orçamentos novos chamados "Nome · Categoria";
- o total de cada grupo é a soma dos itens em reais (por pessoa × 2); inclusos, prós, contras e nota ficam no primeiro grupo (a nota de 1–5 vira 0–10);
- se o orçamento estava "escolhido", os novos também ficam escolhidos; viagens com orçamento previsto e sem alternativas ganham um "Pacote completo" já escolhido;
- a tabela `budget_items` continua no banco, sem uso, como cópia de segurança.

O previsto da viagem é a soma dos orçamentos escolhidos (um de hospedagem, um de passagem, vários pacotes).

### Lembretes de contagem regressiva (30, 15, 7 e 1 dia)
- A função `gerar_lembretes()` do Postgres cria os avisos para os dois usuários. É idempotente (chave única viagem + marco + pessoa) e respeita a preferência de cada um.
- A migration tenta agendá-la com **pg_cron** (todo dia, 8h de Brasília). Se o seu projeto não tiver pg_cron, use o workflow `.github/workflows/lembretes.yml`: cadastre nos *Secrets* do repositório `SUPABASE_URL` e `SUPABASE_SERVICE_KEY` (a service key **só** vai lá, nunca no código).
- Como reforço, o app também chama a função ao abrir.

### Mapa
Terra e marcadores usam a mesma projeção e o mesmo grupo de zoom. Coordenadas de destinos e viagens são auditadas contra o polígono do país (`country_code`); as que caem fora são refeitas pela busca (Nominatim, ≥ 1,1 s entre chamadas) ou trocadas pelo centro do país. Teste no navegador: `node scripts/teste-mapa.mjs <url> <pasta>` (falha se o marcador de Foz do Iguaçu sair do Brasil em qualquer zoom, tema ou tamanho de tela).

### Verificações
`npx tsc -b`, `npm run lint`, `npm test`, `npm run check:contrast`, `npm run build`, `node scripts/teste-fluxo.mjs <url> <pasta> [light|dark] [celular|desktop]`.

## Rodada 4 (ajustes de dezembro/2026)

**Migration nova** (rode no SQL Editor, depois das outras sete): `20261222000001_destinos_fotos_status.sql`. Ela adiciona as colunas de foto dos destinos, cria o bucket público `destinos` com escrita só dos dois usuários, cria a função e o gatilho do status automático e converte as mensagens manuais antigas em avisos comuns. Nada é apagado.

- **Destinos**: duas visualizações (Quadro e Lista; a última escolha fica salva por pessoa), barra de filtros (busca, status em múltipla escolha, país, mês da época ideal, ordenação) e "Limpar filtros". Por padrão só aparecem os destinos ativos; os visitados aparecem ao marcar "Visitado".
- **Fotos**: ao salvar um destino sem foto, o app busca em segundo plano pela API REST da Wikipédia (resumo da página, sem chave) e guarda a URL e a atribuição. Só artigos de lugar são aceitos (com coordenadas e perto do destino, para "Bonito" não virar o peixe). Menu ⋯ → Trocar foto: enviar imagem (~1200 px em WebP, bucket `destinos`), colar link, buscar de novo ou remover. A busca roda uma vez para os destinos existentes (idempotente).
- **Status do destino**: viagem criada → "planejando"; concluída (marcada ou com data final passada) → "visitado"; viagem excluída ou reaberta → volta ao status anterior. Roda no app (ao abrir e quando algo muda) e no Postgres (gatilho em `trips` e função `sincronizar_status_destinos()`).
- **Layout**: sidebar menor (Viagens, Metas, Destinos), pesquisa central menor, botão de modo discreto (olho) no header, menu do perfil só com Perfil e Aparência no grupo de cima, títulos sem rótulo, painéis laterais trocados por diálogos centrais (Drawer no celular), notificações só geradas por ações.
- **Cores**: Hugo em azul e Cecília em violeta (tokens `--person-hugo` e `--person-cecilia`, validados no `check:contrast`). A barra de metas não tem mais legenda: cada trecho tem Tooltip com nome e valor.
- **Do painel de gestão**: ações rápidas na pesquisa (Ctrl K), atalhos `G` + letra, filtros que lembram a sessão e backup completo em JSON (Configurações > Dados).

## Rodada 5

**Migration nova** (rode no SQL Editor, depois das outras oito): `20261223000001_destinos_estado_checklist_catalogo.sql`. Adiciona `destinations.state_code`, `checklist_items.catalog_key` (único por viagem e pessoa), `trips.checklist_seeded` e a função `gerar_checklist(uuid)`. Nada é apagado.

- **Design system**: Tabs oficial para trocar de modo ou conteúdo (categorias de orçamento, Quadro/Lista), RadioGroup para escolhas dentro de formulários (valor do casal ou por pessoa, tema, quem guardou), Toggle oficial nos chips e Select/Combobox nas escolhas.
- **Destinos**: só "Filtrar" (Popover com status, país e época; Badge com a quantidade) e "Ordenar" (DropdownMenu com RadioGroup). Busca pela pesquisa global (Ctrl K). Galeria removida (quem a usava passa para o Quadro). Estado junto à cidade ("Paraty, RJ").
- **Novo destino**: país e lugar em Combobox; lugares famosos por país em `src/data/popularPlaces.ts` (38 países, coordenadas validadas contra o polígono do país nos testes); texto livre continua com geocoding em segundo plano; época em Select de meses e orçamento em Select de valores.
- **Orçamento**: no máximo 5 opções prontas por grupo (em `src/lib/catalogos/orcamento.ts`). Comparação só com a tabela: barras finas, "Mais barato", diferenças no Incluso (Switch "Mostrar itens iguais"), prós e contras por coluna.
- **Viagem**: abas Orçamento, Roteiro, Checklist, Gastos, Acerto de contas (abre em Orçamento antes da viagem e em Gastos durante ou depois). O checklist de cada pessoa é gerado do catálogo (`src/lib/catalogos/checklist.ts`) na primeira abertura, em Accordion por categoria; itens manuais vão para "Outros".
- **Mapa**: divisões dos estados do Brasil (IBGE, `src/data/estados-br.json`, gerado por `scripts/gerar-estados.mjs`), carregadas ao aproximar, com sigla em zoom alto e Tooltip com o nome. Lista de países sem barras, só em cinza.
- **Visão geral**: título "Olá, Hugo" (ou Cecília), sem descrição.

## Rodada 6

- **Seletor de período**: a causa do bug era o "arrastar para selecionar": um clique com leve movimento do mouse virava arrasto e o clique seguinte reiniciava o intervalo. O arrasto saiu; agora o 1º clique grava só o início e o 2º fecha o intervalo (invertendo se vier antes). Com dois meses, os dias de fora ficam desligados. Datas são sempre `yyyy-MM-dd` em horário local (`src/lib/datas.ts`); `countTripDays` (26 a 29 = 4 dias, 3 noites) é usada em todo o app. Testes: `DateRangePicker.test.tsx`, `datas.test.ts` e `scripts/teste-periodo.mjs` (navegador real).
- **Modais**: `overflow-hidden` no Dialog/Drawer (rodapé acompanha o arredondamento), "Quem guardou" em linha própria com RadioGroup em duas colunas, "Nova meta" com campos alinhados pelo topo.
- **Meta com gastos previstos**: `base_amount` (antes da viagem) + `planned_costs` (estimativas). Total = soma, editável, com "Usar valor calculado". Popover com a divisão no card da viagem.
- **Orçamentos**: custos adicionais (total = base + adicionais), horários (durações, tempo no destino, avisos de madrugada), seções recolhíveis com estado lembrado por pessoa, "Duplicar" no menu ⋯ e comparação com horários e "Compensa pagar mais?".
- **Motion** (igual ao Painel de gestão v3, `numero-animado.tsx`): `AnimatedNumber` (odômetro com mola, 280/22) e `AnimatedText` (letra a letra, 25 ms). Desligam com `prefers-reduced-motion`.
- Migration: `20261224000001_orcamentos_adicionais_horarios_metas_custos.sql` (aditiva; confere que nenhum total muda).

## Rodada 7: roteiro de Curitiba

- Hospedagem como ponto de partida (Popover), local/funcionamento/duração por item, linha "Aberto…, cerca de 2 h, cerca de 7 km da hospedagem em linha reta", "Fora do horário", total do dia, ordenação por proximidade (só itens sem horário) e "Ideias (sem dia)".
- Seed idempotente por `seed_key` (`src/lib/roteiroCuritiba.ts`, `src/lib/data/roteiroSeed.ts`): confere o período de Curitiba (corrige 29→29 para 26→29 avisando os dois), cria 6 itens e nunca apaga nada.
- Migration: `20261225000001_roteiro_locais_hospedagem_ideias.sql`.

## Rodada 8: Recordações, Foz do Iguaçu e animações

- **Recordações** (`/recordacoes`, atalho G + R): estante de livros (um por lugar visitado), cada livro abre num álbum com varal de polaroids (arrastar, rolar, setas ou teclado), legenda e visualização grande por foto, e a história escrita pelos dois. Fotos: ~1600 px em WebP, no bucket `recordacoes` (Supabase) ou no próprio aparelho (modo local). Dados em `memories` e `memory_photos`.
- **Foz do Iguaçu** (26 a 28/06/2026): cadastrada uma única vez no modo local; os dados agora vivem só no Supabase (o semeador foi removido do repositório para não duplicar gastos nem expor valores).
- **Destinos**: cards sempre mostram época e orçamento ("Qualquer época" / "Sem estimativa" quando vazios); a foto é 16:9 no card e na página interna e "viaja" de uma tela para a outra (View Transitions API, `src/lib/transicao.ts`; sem suporte ou com movimento reduzido, navega normal). Fotos da Wikipédia agora em 1280 px, com fallback para 960 e 500.
- **Notificações**: só leitura (marcar como lida ou não lida); sem remover. Aviso novo do parceiro também aparece como toast do Sonner.
- **Animações**: regra global em `index.css` (`#conteudo`): cards, itens de lista, linhas de tabela, painéis de aba e descrição do título entram em cascata; mais números em `AnimatedNumber`.
- Migration: `20261226000001_recordacoes.sql` (NÃO aplicada no Supabase). Teste no navegador: `node scripts/teste-recordacoes.mjs <url> <pasta-capturas> [pasta-fotos]`.

## Rodada 8 (parte B): ajustes de transição, estante, mapa, nomes e toasts

- **Transição dos Destinos**: a foto do card "viaja" até o detalhe e volta (botão Voltar e voltar do navegador), com o resto da tela em fade + 8 px, ~500 ms. Usa a View Transitions API (`src/lib/transicao.ts`); desligada com "reduzir movimento". O pacote `motion` não está instalado, por isso não se usou `layoutId`.
- **Detalhe do destino**: foto à esquerda e informações/passagens à direita no desktop; empilhado no celular.
- **Recordações**: estante minimalista (prateleira = linha fina), livros 1,8× maiores, título vertical lido de baixo para cima, 10 cores novas com cor de texto automática (contraste ≥ 4,5:1, testado em `cores.test.ts`).
- **Mapa**: passar o mouse (desktop) ou tocar (celular) num lugar visitado, ou passar o mouse numa linha de "Viagens por país", mostra a prévia (`PreviewLugar.tsx`) com as fotos em fade a cada 2,5 s e o botão "Ver recordações".
- **Nomes de lugares**: `formatPlace` ("Cidade, UF") em `src/lib/lugar.ts`; ~70 cidades do Brasil em `popularPlaces.ts` (testes: dentro do polígono do estado, sem duplicatas). `migrarLugares` limpa sufixos entre parênteses e preenche a UF dos destinos já cadastrados, sem apagar nada, e avisa nas notificações cada nome alterado.
- **Filtros de Destinos**: corrigido o Popover (faltava `grid` para o espaçamento valer e rolagem interna com altura máxima).
- **Visão geral**: atividade recente limitada a 6, em largura total, uma linha por atividade.
- **Toasts**: neutros e invertidos ao tema (Light preto, Dark branco), tipo só por ícone, sem botão de fechar, 4 s; entram no `npm run check:contrast`.
- **Modal "Guardar valor"**: "Quem guardou" em 2 colunas com avatar, nome truncado e anel + check no selecionado.
- **Banco (Supabase)**: aplicar `supabase/migrations/20261226000001_recordacoes.sql` e depois `20261226000002_lugares_estados_cores_recordacoes.sql` (preserva os dados).
- Teste no navegador: `node scripts/teste-rodada9.mjs http://localhost:5173/ <pasta-de-capturas>`.
