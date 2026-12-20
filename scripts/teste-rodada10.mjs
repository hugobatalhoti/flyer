// Teste no navegador da rodada 10 (escala de cinza, abas, barra inferior, Destinos, livro de Recordações...).
// Uso: node scripts/teste-rodada10.mjs <url-modo-local> <pasta-capturas>
// (rode o app SEM as variáveis do Supabase para cair no modo local; os dados são semeados aqui)
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const [base, saida] = process.argv.slice(2)
mkdirSync(saida, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const confere = (c, m) => { if (c) console.log('✓', m); else { falhas++; console.error('✗', m) } }
const agora = new Date().toISOString()
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const R = (n, o) => ({ id: id(n), created_at: agora, updated_at: agora, ...o })

const dados = {
  trips: [
    R(1, { name: 'Curitiba', destination_id: null, start_date: '2027-03-26', end_date: '2027-03-29', budget: 1162, currency: 'BRL', status: 'planejada', approx_total: null, checklist_seeded: true, country_code: 'BR', state_code: 'PR', place: 'Curitiba', latitude: null, longitude: null, coords_ok: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null }),
    R(2, { name: 'Foz do Iguaçu', destination_id: null, start_date: '2026-10-01', end_date: '2026-10-05', budget: 0, currency: 'BRL', status: 'concluida', approx_total: null, checklist_seeded: true, country_code: 'BR', state_code: 'PR', place: 'Foz do Iguaçu', latitude: null, longitude: null, coords_ok: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null }),
  ],
  expenses: [
    R(10, { trip_id: id(2), amount: 320.5, currency: 'BRL', exchange_rate: 1, category: 'passeios', spent_on: '2026-10-02', description: 'Parque das Aves', paid_by: 'hugo', share_hugo: 50, receipt_path: null }),
    R(11, { trip_id: id(1), amount: 80, currency: 'BRL', exchange_rate: 1, category: 'alimentacao', spent_on: '2026-12-01', description: 'Jantar', paid_by: 'cecilia', share_hugo: 50, receipt_path: null }),
  ],
  memories: [R(20, { trip_id: id(2), destination_id: null, title: 'Foz do Iguaçu', subtitle: 'Nossa primeira viagem', story: 'A gente chegou cansado, mas as Cataratas apagaram tudo.\n\nÀ noite jantamos tarde e rimos de tudo.', color: 'grafite', cover_url: null, cover_path: null, cover_font: 'padrao', happened_on: '2026-10-01' })],
  memory_photos: [1, 2, 3, 4, 5].map((n) => R(30 + n, { memory_id: id(20), url: `${base}icons/icon-512.png?f=${n}`, storage_path: null, caption: '', sort_order: n })),
}

async function semear(page) {
  await page.goto(`${base}#/`); await page.waitForTimeout(1500)
  await page.evaluate(async (dados) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('flyer', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const tx = db.transaction('rows', 'readwrite'); const st = tx.objectStore('rows')
    for (const [tabela, linhas] of Object.entries(dados)) for (const row of linhas) st.put({ table: tabela, id: row.id, row })
    await new Promise((res) => { tx.oncomplete = res })
    db.close()
  }, dados)
  await page.reload(); await page.waitForTimeout(2500)
}
const semRolagemH = (page, w) => page.evaluate((w) => document.documentElement.scrollWidth <= w, w)
/** Elementos que passam da borda da tela (ignora o que rola de propósito, o que é só para leitor de tela e as letras em animação). */
const estouros = (page) => page.evaluate(() => {
  const r = []
  const rolavel = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowX)) return true } return false }
  for (const el of document.querySelectorAll('#conteudo *, header *, nav *')) {
    const b = el.getBoundingClientRect()
    if (b.width === 0 || b.height === 0 || el.closest('.sr-only, [class*="letra-entra"], [class*="numero-entra"], [data-slot=progress]')) continue
    const cs = getComputedStyle(el)
    if (cs.position === 'absolute' && b.width <= 1) continue
    if ((b.right > innerWidth + 1 || b.left < -1) && !rolavel(el) && !el.closest('[class*="sr-only"]') && !/letra|inline-block whitespace-nowrap/.test(String(el.className))) r.push(`${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 30)}" fora da tela`)
  }
  return r.slice(0, 5)
})

for (const [nome, vp, touch, tema] of [['celular360', { width: 360, height: 780 }, true, 'light'], ['celular390', { width: 390, height: 844 }, true, 'dark'], ['desktop', { width: 1440, height: 900 }, false, 'light'], ['desktop', { width: 1440, height: 900 }, false, 'dark']]) {
  const mobile = touch
  const ctx = await browser.newContext({ viewport: vp, locale: 'pt-BR', hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 })
  await ctx.addInitScript((t) => localStorage.setItem('flyer-tema', t), tema)
  const page = await ctx.newPage()
  const tag = `${nome}-${tema}`
  const erros = []
  page.on('pageerror', (e) => erros.push(e.message))
  await semear(page)
  console.log(`\n== ${tag} ==`)
  for (const [rota, hash] of [['inicio', '#/'], ['viagens', '#/viagens'], ['viagem', `#/viagens/${id(1)}`], ['viagem-passada', `#/viagens/${id(2)}`], ['destinos', '#/destinos'], ['recordacoes', '#/recordacoes'], ['livro', `#/recordacoes/${id(20)}`], ['config', '#/config'], ['config-aparencia', '#/config/aparencia'], ['config-conta', '#/config/conta']]) {
    await page.goto(`${base}${hash}`); await page.waitForTimeout(1200)
    await page.screenshot({ path: `${saida}/${tag}-${rota}.png`, fullPage: false })
    confere(await semRolagemH(page, vp.width), `${tag} ${rota}: sem rolagem horizontal`)
    const e = await estouros(page)
    confere(e.length === 0, `${tag} ${rota}: sem texto estourando ${e.join(' | ')}`)
  }
  // abas da viagem: mesma altura, dentro do contêiner
  await page.goto(`${base}#/viagens/${id(1)}`); await page.waitForTimeout(1000)
  const abas = await page.evaluate(() => { const l = document.querySelector('[aria-label="Seções da viagem"]'); if (!l) return null; const lb = l.getBoundingClientRect(); return [...l.querySelectorAll('[role=tab]')].filter((t) => t.getBoundingClientRect().width).map((t) => { const b = t.getBoundingClientRect(); return { h: Math.round(b.height * 10) / 10, dentro: b.top >= lb.top && b.bottom <= lb.bottom && b.left >= lb.left && b.right <= lb.right, quebra: t.scrollWidth > t.clientWidth } }) })
  confere(!!abas && new Set(abas.map((a) => a.h)).size === 1 && abas.every((a) => a.dentro && !a.quebra), `${tag}: abas da viagem com a mesma altura e dentro do contêiner ${JSON.stringify(abas)}`)
  if (mobile) {
    const barra = await page.evaluate(() => { const n = document.querySelector('nav[aria-label="Navegação principal"]'); const c = document.querySelector('#conteudo'); if (!n || !c) return null; const b = n.getBoundingClientRect(), cs = getComputedStyle(c); return { esq: b.left, dir: innerWidth - b.right, padEsq: parseFloat(cs.paddingLeft), itens: n.querySelectorAll('a').length, blur: getComputedStyle(n).backdropFilter } })
    confere(barra && Math.abs(barra.esq - barra.padEsq) < 1 && Math.abs(barra.dir - barra.padEsq) < 1 && barra.itens === 5 && /blur/.test(barra.blur), `${tag}: barra inferior com a largura do grid ${JSON.stringify(barra)}`)
    const cab = await page.evaluate(() => ({ plus: !!document.querySelector('header [aria-label="Registrar gasto"]'), olho: !!document.querySelector('header [aria-label="Ocultar valores"], header [aria-label="Mostrar valores"]'), busca: !!document.querySelector('header [aria-label^="Pesquisar"]'), flutuante: !!document.querySelector('main [aria-label="Registrar gasto"], #conteudo [aria-label="Registrar gasto"]:not(header *)') && getComputedStyle(document.querySelector('#conteudo [aria-label="Registrar gasto"]') ?? document.body).position === 'fixed' }))
    confere(cab.plus && cab.olho && !cab.busca, `${tag}: header com + e olho, sem busca ${JSON.stringify(cab)}`)
  } else {
    const busca = await page.evaluate(() => !!document.querySelector('header [aria-label^="Pesquisar"]'))
    confere(!busca, `${tag}: sem busca no header`)
  }
  // Destinos: botão único de opções
  await page.goto(`${base}#/destinos`); await page.waitForTimeout(1000)
  const dest = await page.evaluate(() => ({ opcoes: !!document.querySelector('[aria-label^="Visualização, ordem e filtros"]'), soltos: document.querySelectorAll('[aria-label="Ordenar por"], [aria-label="Mostrar destinos"], [aria-label="Modo de visualização"]').length }))
  confere(dest.opcoes && dest.soltos === 0, `${tag}: Destinos com um único botão de opções ${JSON.stringify(dest)}`)
  await page.click('[aria-label^="Visualização, ordem e filtros"]'); await page.waitForTimeout(600)
  await page.screenshot({ path: `${saida}/${tag}-destinos-opcoes.png` })
  await page.getByRole('radio', { name: 'Orçamento' }).click()
  await page.getByRole('button', { name: 'Aplicar' }).click(); await page.waitForTimeout(500)
  const ponto = await page.evaluate(() => !!document.querySelector('[aria-label="Visualização, ordem e filtros (alterados)"]'))
  confere(ponto, `${tag}: indicador de opções alteradas`)
  // Menu do card de destino
  const menu = page.locator('[aria-label^="Opções de"]').first()
  await menu.click(); await page.waitForTimeout(500)
  await page.screenshot({ path: `${saida}/${tag}-menu-destino.png` })
  const trocar = page.getByText('Trocar foto').first()
  await trocar.click(); await page.waitForTimeout(500)
  await page.screenshot({ path: `${saida}/${tag}-menu-destino-foto.png` })
  const opcoesVisiveis = await page.evaluate(() => [...document.querySelectorAll('[role=menuitem], [data-vaul-no-drag] button, [data-vaul-drawer] button')].filter((e) => /galeria|Buscar|Remover|Enviar imagem/.test(e.textContent || '')).map((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight }))
  confere(opcoesVisiveis.length >= 3 && opcoesVisiveis.every(Boolean), `${tag}: opções de trocar foto inteiras na tela ${JSON.stringify(opcoesVisiveis)}`)
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.keyboard.press('Escape')
  // Livro: menu e persistência
  await page.goto(`${base}#/recordacoes/${id(20)}`); await page.waitForTimeout(1200)
  await page.getByRole('button', { name: 'Opções do livro' }).click(); await page.waitForTimeout(500)
  await page.screenshot({ path: `${saida}/${tag}-livro-menu.png` })
  await page.getByText('Cores e capa').first().click(); await page.waitForTimeout(700)
  await page.getByRole('radio', { name: 'Vinho' }).count()
  await page.getByRole('radio', { name: 'Aqua Splash' }).click()
  await page.getByRole('radio', { name: /Elegante/ }).click()
  await page.screenshot({ path: `${saida}/${tag}-livro-capa.png` })
  await page.getByRole('button', { name: 'Salvar capa' }).click(); await page.waitForTimeout(800)
  await page.reload(); await page.waitForTimeout(2000)
  const salvo = await page.evaluate(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('flyer', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const lin = await new Promise((res) => { const q = db.transaction('rows').objectStore('rows').get(['memories', '00000000-0000-4000-8000-000000000020']); q.onsuccess = () => res(q.result?.row) })
    db.close(); return { color: lin?.color, fonte: lin?.cover_font }
  })
  confere(salvo.color === 'aqua' && salvo.fonte === 'elegante', `${tag}: cor e fonte do livro persistem após recarregar ${JSON.stringify(salvo)}`)
  await page.screenshot({ path: `${saida}/${tag}-livro-depois.png` })
  confere(erros.length === 0, `${tag}: sem erros de JavaScript ${erros.join(' | ')}`)
  await ctx.close()
}
await browser.close()
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo')
process.exit(falhas ? 1 : 0)
