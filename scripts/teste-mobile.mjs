// Teste no navegador da rodada 2 de ajustes de celular.
// Uso: node scripts/teste-mobile.mjs <url-modo-local> <pasta-capturas> <dados.json> <pasta-fotos>
// (rode o app SEM as variáveis do Supabase para cair no modo local; os dados vêm de um JSON de backup)
import { chromium } from 'playwright-core'
import { readFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [base, saida, dadosJson, pastaFotos] = process.argv.slice(2)
mkdirSync(saida, { recursive: true })
const dados = JSON.parse(readFileSync(dadosJson, 'utf8'))
const fotos = readdirSync(pastaFotos).filter((n) => n.endsWith('.webp')).sort().slice(0, 8).map((n) => join(pastaFotos, n))
const browser = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const confere = (c, m) => { if (c) console.log('✓', m); else { falhas++; console.error('✗', m) } }

async function semear(page) {
  await page.goto(`${base}#/`); await page.waitForTimeout(1500)
  await page.evaluate(async (dados) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('flyer', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const tx = db.transaction('rows', 'readwrite'); const st = tx.objectStore('rows')
    await new Promise((res) => { const q = st.index('porTabela').getAllKeys('destinations'); q.onsuccess = () => { for (const k of q.result) st.delete(k); res() } })
    for (const [tabela, linhas] of Object.entries(dados)) { if (tabela === 'notifications') continue; for (const row of linhas) st.put({ table: tabela, id: row.id, row }) }
    await new Promise((res) => { tx.oncomplete = res })
    db.close()
  }, dados)
  await page.reload(); await page.waitForTimeout(2500)
}
const semRolagemHorizontal = (page, vp) => page.evaluate((w) => document.documentElement.scrollWidth <= w, vp.width)
const semRolagemVertical = (page) => page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1)

const rotas = [['inicio', '#/'], ['acerto', '#/acerto'], ['viagens', '#/viagens'], ['destinos', '#/destinos'], ['mapa', '#/mapa'], ['recordacoes', '#/recordacoes'], ['config', '#/config'], ['config-conta', '#/config/conta'], ['config-aparencia', '#/config/aparencia'], ['config-notificacoes', '#/config/notificacoes'], ['config-dados', '#/config/dados']]
const celulares = [['celular', { width: 390, height: 844 }], ['celular360', { width: 360, height: 780 }]]

for (const [nome, vp, touch, tema] of [...celulares.flatMap(([n, v]) => [[n, v, true, 'light'], [n, v, true, 'dark']]), ['desktop', { width: 1440, height: 900 }, false, 'light'], ['desktop', { width: 1440, height: 900 }, false, 'dark']]) {
  const mobile = touch
  const ctx = await browser.newContext({ viewport: vp, locale: 'pt-BR', hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 })
  if (tema === 'dark') await ctx.addInitScript(() => localStorage.setItem('flyer-tema', 'dark'))
  const page = await ctx.newPage()
  const tag = `${nome}-${tema}`
  const erros = []
  page.on('pageerror', (e) => erros.push(String(e)))
  await semear(page)
  const nav = page.locator('nav[aria-label="Navegação principal"]')

  if (mobile) {
    // ---------- app nativo: zoom, seleção, toque
    const meta = await page.getAttribute('meta[name=viewport]', 'content')
    confere(/user-scalable=no/.test(meta) && /maximum-scale=1/.test(meta) && /viewport-fit=cover/.test(meta), `${tag}: viewport bloqueia zoom`)
    const css = await page.evaluate(() => ({ ta: getComputedStyle(document.documentElement).touchAction, us: getComputedStyle(document.body).userSelect, ob: getComputedStyle(document.documentElement).overscrollBehaviorY }))
    confere(css.ta === 'manipulation' && css.us === 'none' && css.ob === 'none', `${tag}: touch-action manipulation, user-select none, overscroll none (${JSON.stringify(css)})`)

    // ---------- barra inferior em vidro, só ícones
    const links = await nav.locator('a').evaluateAll((els) => els.map((e) => ({ rotulo: e.getAttribute('aria-label'), texto: [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('') + [...e.querySelectorAll('span')].filter((x) => !x.closest('[aria-hidden=true]') && !x.closest('[data-slot=avatar]')).map((x) => x.textContent.trim()).join(''), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })))
    confere(links.length === 4 && links.every((l) => l.w >= 48 && l.h >= 48 && l.rotulo), `${tag}: 4 itens ≥48px com aria-label (${links.map((l) => l.rotulo).join(', ')})`)
    confere(links.every((l) => !l.texto), `${tag}: barra só com ícones, sem texto`)
    const vidro = await nav.evaluate((el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { bf: s.backdropFilter || s.webkitBackdropFilter, raio: parseFloat(s.borderTopLeftRadius), esq: r.left, dir: innerWidth - r.right, baixo: innerHeight - r.bottom } })
    confere(/blur\(2[0-8]px\)/.test(vidro.bf) && vidro.raio >= 24 && vidro.esq > 8 && vidro.dir > 8 && vidro.baixo > 8, `${tag}: pílula flutuante com blur (${vidro.bf}) e margens (${Math.round(vidro.esq)}/${Math.round(vidro.dir)}/${Math.round(vidro.baixo)})`)
    const bordaPerfil = await nav.locator('a').last().evaluate((a) => [...a.querySelectorAll('*')].every((e) => !/ring|border/.test(String(e.className)) || /border-0/.test(String(e.className))) && getComputedStyle(a.querySelector('[data-slot=avatar]')).boxShadow === 'none')
    confere(bordaPerfil, `${tag}: perfil sem borda ao redor do ícone`)
    confere(await nav.locator('a').first().getAttribute('aria-current') === 'page', `${tag}: item ativo marcado`)

    // ---------- header: título à esquerda; lupa e sino à direita
    const hd = await page.$$eval('header button', (els) => els.filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(), s = e.querySelector('svg')?.getBoundingClientRect(); return { n: e.getAttribute('aria-label'), w: r.width, h: r.height, i: s ? Math.round(s.width) : 0, x: Math.round(r.left) } }))
    confere(hd.length === 2 && hd.every((b) => b.w >= 44 && b.h >= 44 && b.i >= 22), `${tag}: header com lupa e sino 44px/ícone 24 (${JSON.stringify(hd.map((b) => [b.n, b.w, b.i]))})`)
    confere(hd[0].x > vp.width / 2 && /Pesquisar/.test(hd[0].n), `${tag}: lupa à direita, ao lado do sino`)
    confere((await page.locator('header h1').innerText()) === 'Visão geral', `${tag}: título da página no header`)
    const h1Visiveis = await page.$$eval('#conteudo h1', (els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 }).length)
    confere(h1Visiveis === 0, `${tag}: sem título grande no corpo da página`)
    // sino: sem tooltip por foco
    await page.getByRole('button', { name: /Notificações/ }).tap(); await page.waitForTimeout(500)
    confere((await page.locator('[data-slot=tooltip-content]').count()) === 0, `${tag}: sem tooltip ao tocar no sino`)
    const telaNotif = page.getByRole('dialog', { name: 'Notificações' })
    const caixaN = await telaNotif.boundingBox()
    confere(caixaN && caixaN.width >= vp.width - 1 && caixaN.height >= vp.height - 2, `${tag}: notificações em tela cheia`)
    confere(await telaNotif.getByText(/Hoje|Anteriores|Nenhuma notificação/).first().isVisible(), `${tag}: notificações agrupadas / estado vazio`)
    await page.screenshot({ path: join(saida, `${tag}-notificacoes.png`) })
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)

    // ---------- busca em tela cheia acima do teclado
    await page.getByRole('button', { name: 'Pesquisar' }).tap(); await page.waitForTimeout(500)
    const busca = page.getByRole('dialog', { name: 'Pesquisar' })
    await page.evaluate(() => { document.documentElement.style.setProperty('--kb', '320px'); document.documentElement.style.setProperty('--vvh', `${innerHeight - 320}px`) })
    await page.waitForTimeout(300)
    const cb = await busca.boundingBox()
    confere(cb.y >= 0 && Math.round(cb.y + cb.height) <= vp.height - 320 + 1, `${tag}: busca inteira acima do teclado simulado (base ${Math.round(cb.y + cb.height)} de ${vp.height - 320})`)
    const campo = busca.getByPlaceholder('Pesquisar no Flyer')
    confere(await campo.isVisible() && (await campo.boundingBox()).y < 90, `${tag}: campo de busca no topo`)
    await campo.fill('foz'); await page.waitForTimeout(300)
    confere((await busca.getByRole('option').count()) > 0, `${tag}: busca devolve resultados`)
    await page.screenshot({ path: join(saida, `${tag}-busca.png`) })
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    await page.evaluate(() => { document.documentElement.style.removeProperty('--kb'); document.documentElement.style.removeProperty('--vvh') })
  } else {
    confere(!(await nav.isVisible()), `${tag}: sem barra inferior no desktop`)
    confere(await page.getByRole('button', { name: /menu do perfil/ }).isVisible(), `${tag}: perfil no header do desktop`)
  }

  // ---------- rotas: sem rolagem horizontal
  for (const [r, h] of rotas) {
    await page.goto(`${base}${h}`); await page.waitForTimeout(r === 'mapa' ? 2500 : 1100)
    confere(await semRolagemHorizontal(page, vp), `${tag} ${r}: sem rolagem horizontal`)
    if (mobile && ['destinos', 'mapa'].includes(r)) confere(await semRolagemVertical(page), `${tag} ${r}: tela única, sem rolagem vertical`)
    await page.screenshot({ path: join(saida, `${tag}-${r}.png`) })
  }

  if (mobile) {
    // ---------- Visão geral: sem Metas, com Saldo entre vocês
    await page.goto(`${base}#/`); await page.waitForTimeout(900)
    confere((await page.getByText('Metas ativas').isVisible()) === false, `${tag} visão geral: sem card de Metas`)
    await page.getByRole('link', { name: /Saldo entre vocês/ }).tap(); await page.waitForTimeout(700)
    confere(page.url().endsWith('/acerto') && await page.getByText('Saldo geral').isVisible(), `${tag} visão geral: o card abre o Acerto de contas`)
    confere(await page.getByRole('button', { name: 'Voltar' }).first().isVisible(), `${tag} acerto: seta de voltar no header`)

    // ---------- Perfil estilo WhatsApp
    await nav.locator('a').last().tap(); await page.waitForTimeout(700)
    const lista = await page.locator('nav[aria-label="Perfil e configurações"] a').allInnerTexts()
    confere(['Conta', 'Acerto de contas', 'Aparência', 'Notificações', 'Privacidade', 'Dados'].every((t) => lista.some((l) => l.includes(t))), `${tag} perfil: lista de botões em linha (${lista.map((l) => l.split('\n')[0]).join(', ')})`)
    confere(await page.locator('#conteudo [data-slot=avatar]').first().isVisible(), `${tag} perfil: foto grande no topo`)
    confere((await page.getByText('Nome do parceiro').count()) === 0, `${tag} perfil: sem campo do nome do parceiro`)
    await page.getByRole('link', { name: /Aparência/ }).tap(); await page.waitForTimeout(600)
    confere(await page.locator('header h1').innerText() === 'Aparência' && await page.getByRole('button', { name: 'Voltar' }).first().isVisible(), `${tag} perfil: subpágina em pilha com voltar`)
    const grupo = page.getByRole('tablist', { name: 'Tema' })
    confere(await grupo.isVisible() && (await grupo.getByRole('tab').count()) === 3, `${tag} aparência: tema em controle segmentado único`)
    await page.getByRole('button', { name: 'Voltar' }).first().tap(); await page.waitForTimeout(500)
    confere(page.url().endsWith('/config'), `${tag} perfil: voltar leva à lista`)
    await page.goto(`${base}#/config/conta`); await page.waitForTimeout(700)
    confere((await page.getByText('Nome do parceiro').count()) === 0 && await page.getByLabel('Seu nome').isVisible(), `${tag} conta: só o próprio nome`)
    await page.locator('button', { hasText: /^(Escolher|Trocar) foto$/ }).waitFor()
    await page.locator('input[type=file][aria-label="Escolher foto de perfil"]').setInputFiles(fotos[0]); await page.waitForTimeout(900)
    const editor = page.getByRole('dialog', { name: 'Ajustar foto' })
    confere(await editor.isVisible() && await editor.getByRole('slider').count() === 1, `${tag} foto de perfil: editor de enquadramento com zoom`)
    await page.screenshot({ path: join(saida, `${tag}-editor-foto.png`) })
    await editor.getByRole('button', { name: 'Salvar foto' }).tap(); await page.waitForTimeout(1500)
    confere(await page.waitForSelector('#conteudo [data-slot=avatar] img', { timeout: 8000 }).then(() => true, () => false), `${tag} foto de perfil: recorte salvo e exibido`)
    await page.getByRole('button', { name: 'Reenquadrar' }).tap(); await page.waitForTimeout(900)
    confere(await page.getByRole('dialog', { name: 'Ajustar foto' }).isVisible(), `${tag} foto de perfil: dá para reenquadrar depois`)
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)

    // ---------- Viagens + Destinos
    await page.goto(`${base}#/viagens`); await page.waitForTimeout(900)
    const bs = await page.$$eval('#conteudo button, #conteudo a[href="#/destinos"]', (els) => els.filter((e) => /Nova viagem|Destinos/.test(e.textContent)).map((e) => e.textContent.trim()))
    confere(bs.includes('Nova viagem') && bs.includes('Destinos'), `${tag} viagens: [Nova viagem] e [Destinos] no topo`)
    confere((await page.getByText('Acerto de contas geral').count()) === 0, `${tag} viagens: acerto fora da tela`)
    await page.getByRole('link', { name: 'Destinos' }).first().tap(); await page.waitForTimeout(900)
    confere(page.url().endsWith('/destinos') && await page.getByRole('button', { name: 'Novo destino' }).isVisible() && (await page.getByRole('button', { name: /Nova viagem/ }).count()) === 0, `${tag} destinos: só [Novo destino]`)
    const alturas = await page.$$eval('#conteudo [role=tablist]', (els) => els.filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height)))
    confere(alturas.length === 4 && new Set(alturas).size === 1, `${tag} destinos: controles com a mesma altura (${alturas.join(', ')})`)
    confere(await semRolagemVertical(page), `${tag} destinos: tela única`)
    await page.getByRole('tab', { name: 'Lista' }).tap().catch(() => {}); await page.waitForTimeout(300)
    await page.screenshot({ path: join(saida, `${tag}-destinos-controles.png`) })

    // ---------- seleção de texto desativada em cartões
    const sel = await page.evaluate(() => { const el = document.querySelector('#conteudo li, #conteudo [data-slot=card]'); return el ? getComputedStyle(el).userSelect : 'none' })
    confere(sel === 'none', `${tag}: texto de cartões não é selecionável`)

    // ---------- detalhe da viagem e do destino em tela única
    await page.goto(`${base}#/viagens`); await page.waitForTimeout(800)
    await page.locator('#conteudo a[href^="#/viagens/"]').first().tap(); await page.waitForTimeout(1200)
    confere(await semRolagemVertical(page), `${tag} viagem: detalhe em uma tela, sem rolagem da página`)
    confere(await semRolagemHorizontal(page, vp), `${tag} viagem: sem rolagem horizontal`)
    await page.screenshot({ path: join(saida, `${tag}-viagem-detalhe.png`) })
    await page.goto(`${base}#/destinos`); await page.waitForTimeout(900)
    await page.locator('#conteudo a[href^="#/destinos/"]').first().click({ force: true }); await page.waitForTimeout(1200)
    confere(await semRolagemVertical(page), `${tag} destino: detalhe em uma tela, sem rolagem da página`)
    await page.screenshot({ path: join(saida, `${tag}-destino-detalhe.png`) })
  }

  // ---------- Recordações (celular e desktop)
  await page.goto(`${base}#/recordacoes`); await page.waitForTimeout(1200)
  const livro = page.getByRole('button', { name: /Abrir o livro/ }).first()
  await livro.click(); await page.waitForTimeout(900)
  confere(page.url().includes('/recordacoes/'), `${tag} recordações: abre o livro`)
  await page.locator('input[type=file][multiple]').setInputFiles(fotos)
  await page.waitForFunction((n) => document.querySelectorAll('[aria-roledescription=carrossel] img').length >= n, fotos.length, { timeout: 90000 })
  const slides = await page.$$eval('[aria-roledescription=carrossel] li', (els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))
  confere(slides.length === fotos.length && slides[0] >= (mobile ? vp.width * 0.8 : 500), `${tag} livro: carrossel com fotos grandes (${slides[0]}px)`)
  const snap = await page.locator('[aria-roledescription=carrossel] ul').evaluate((e) => getComputedStyle(e).scrollSnapType)
  confere(/x/.test(snap), `${tag} livro: encaixe horizontal (snap: ${snap})`)
  await page.screenshot({ path: join(saida, `${tag}-livro.png`) })
  // menu ⋯: etapas separadas
  await page.getByRole('button', { name: 'Opções do livro' }).click(); await page.waitForTimeout(500)
  const itensMenu = mobile ? await page.getByRole('dialog').getByRole('button').allInnerTexts() : await page.getByRole('menuitem').allInnerTexts()
  confere(['Título e data', 'História', 'Cores e capa', 'Fotos', 'Excluir livro'].every((t) => itensMenu.some((i) => i.includes(t))), `${tag} livro: menu ⋯ com 5 opções`)
  await page.screenshot({ path: join(saida, `${tag}-livro-menu.png`) })
  await (mobile ? page.getByRole('dialog').getByRole('button', { name: /^História/ }) : page.getByRole('menuitem', { name: 'História' })).click(); await page.waitForTimeout(800)
  const area = page.getByLabel('História do livro')
  await area.fill('Primeiro parágrafo da nossa viagem.\n\nSegundo parágrafo, com mais detalhes.'); await page.waitForTimeout(1200)
  confere(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('flyer:rascunho-historia:'))), `${tag} história: rascunho salvo sozinho`)
  confere(await area.evaluate((e) => getComputedStyle(e).userSelect) !== 'none', `${tag} história: seleção de texto ativa`)
  await page.screenshot({ path: join(saida, `${tag}-historia.png`) })
  await page.getByRole('button', { name: /Salvar/ }).first().click(); await page.waitForTimeout(700)
  confere(await page.getByText('Primeiro parágrafo da nossa viagem.').isVisible(), `${tag} livro: a história aparece dentro do livro`)
  await page.getByRole('button', { name: 'Opções do livro' }).click(); await page.waitForTimeout(500)
  await (mobile ? page.getByRole('dialog').getByRole('button', { name: /^Cores e capa/ }) : page.getByRole('menuitem', { name: 'Cores e capa' })).click(); await page.waitForTimeout(800)
  const fontes = await page.getByRole('radiogroup', { name: 'Fonte do título' }).getByRole('radio').count()
  confere(fontes >= 5, `${tag} capa: ${fontes} fontes para escolher`)
  await page.getByRole('radiogroup', { name: 'Cor da capa' }).getByRole('radio').nth(5).click()
  await page.getByRole('radiogroup', { name: 'Fonte do título' }).getByRole('radio').nth(3).click(); await page.waitForTimeout(400)
  await page.screenshot({ path: join(saida, `${tag}-capa-editor.png`) })
  await page.getByRole('radio', { name: 'Do livro' }).click().catch(() => page.getByRole('tab', { name: 'Do livro' }).click())
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Usar esta foto na capa' }).first().click(); await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Salvar capa' }).click(); await page.waitForTimeout(800)
  await page.goto(`${base}#/recordacoes`); await page.waitForTimeout(1200)
  await page.screenshot({ path: join(saida, `${tag}-estante.png`) })
  confere(await page.locator('[class*="aspect-[3/4]"] img').count() >= 1, `${tag} estante: capa com a foto escolhida`)
  await page.getByRole('button', { name: /Abrir o livro/ }).first().click(); await page.waitForTimeout(900)
  // visualizador com zoom
  await page.locator('[aria-roledescription=carrossel] li button').first().click(); await page.waitForTimeout(600)
  const vz = page.locator('[data-zoom-foto]')
  confere(await vz.isVisible(), `${tag} visualizador: abre em tela cheia com zoom próprio`)
  await vz.dblclick(); await page.waitForTimeout(400)
  const esc = await vz.locator('img').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
  confere(esc > 2, `${tag} visualizador: zoom aplicado (${esc.toFixed(2)}x)`)
  await page.screenshot({ path: join(saida, `${tag}-visualizador.png`) })
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)

  if (!mobile) {
    await page.goto(`${base}#/config`); await page.waitForTimeout(800)
    confere(await page.getByRole('heading', { name: 'Configurações' }).first().isVisible(), `${tag} config: lista e painel lado a lado`)
    await page.getByRole('link', { name: /Aparência/ }).click(); await page.waitForTimeout(500)
    confere(await page.getByRole('tablist', { name: 'Tema' }).isVisible(), `${tag} config: painel de aparência ao lado`)
  }
  confere(erros.length === 0, `${tag}: sem erros de JavaScript ${erros.slice(0, 2).join(' | ')}`)
  await ctx.close()
}
await browser.close()
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo')
process.exit(falhas ? 1 : 0)
