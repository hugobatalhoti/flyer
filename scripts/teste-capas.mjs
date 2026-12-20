// Teste no navegador: a capa do destino como única fonte de imagem (vínculos, Visão geral, Viagens, Metas, Mapa, troca de capa).
// Uso: node scripts/teste-capas.mjs <url-modo-local> <pasta-capturas>
// (rode o app SEM as variáveis do Supabase: VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npx vite --port 5199 --bypass-lock)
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
const svg = (w, h, cor) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${cor}"/></svg>`)}`
const FOTO_RETRATO = svg(600, 800, '#cc3333'), FOTO_HORIZONTAL = svg(800, 600, '#339966')
const CAPA_CURITIBA = `${base}icons/icon-512.png?capa=curitiba`, CAPA_ILHA = `${base}icons/icon-192.png?capa=ilha`, CAPA_NOVA = `${base}icons/maskable-512.png?capa=nova`

const viagem = (n, o) => R(n, { destination_id: null, budget: 0, currency: 'BRL', approx_total: null, checklist_seeded: true, country_code: 'BR', latitude: -25.5, longitude: -48.3, coords_ok: true, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null, ...o })
const dados = {
  trips: [
    viagem(1, { name: 'Curitiba', place: 'Curitiba', start_date: '2027-03-26', end_date: '2027-03-29', budget: 1162, status: 'planejando' }),
    viagem(2, { name: 'Foz do Iguaçu', place: 'Foz do Iguaçu', start_date: '2026-10-01', end_date: '2026-10-05', status: 'concluida', latitude: -25.55, longitude: -54.58 }),
    viagem(3, { name: 'Ilha do Mel', place: 'Ilha do Mel', start_date: '2027-01-29', end_date: '2027-01-30', budget: 900, status: 'planejando' }),
  ],
  expenses: [R(10, { trip_id: id(2), amount: 320.5, currency: 'BRL', exchange_rate: 1, category: 'passeios', spent_on: '2026-10-02', description: 'Parque das Aves', paid_by: 'hugo', share_hugo: 50, receipt_path: null })],
  goals: [
    R(40, { kind: 'financeira_viagem', title: 'Curitiba em março', target_amount: 1162, target_quantity: null, deadline: '2027-03-01', year: null, trip_id: id(1), destination_id: null, status: 'ativa', scope: 'casal', base_amount: 1162, planned_costs: {} }),
    R(41, { kind: 'financeira_viagem', title: 'Ilha do Mel em janeiro', target_amount: 900, target_quantity: null, deadline: '2027-01-20', year: null, trip_id: id(3), destination_id: null, status: 'ativa', scope: 'casal', base_amount: 900, planned_costs: {} }),
    R(42, { kind: 'financeira_geral', title: 'Reserva de viagens', target_amount: 5000, target_quantity: null, deadline: null, year: null, trip_id: null, destination_id: null, status: 'ativa', scope: 'casal', base_amount: 5000, planned_costs: {} }),
  ],
  memories: [R(20, { trip_id: id(2), destination_id: null, title: 'Foz do Iguaçu', subtitle: '', story: 'Cataratas.', color: 'grafite', cover_url: null, cover_path: null, cover_font: 'padrao', happened_on: '2026-10-01' })],
  memory_photos: [R(31, { memory_id: id(20), url: FOTO_RETRATO, storage_path: null, caption: '', sort_order: 1 }), R(32, { memory_id: id(20), url: FOTO_HORIZONTAL, storage_path: null, caption: '', sort_order: 2 })],
}

/** Lê/grava direto no IndexedDB do app (o app só relê ao recarregar). */
const idb = (page, fn, arg) => page.evaluate(async ({ fn, arg }) => {
  const db = await new Promise((res, rej) => { const r = indexedDB.open('flyer', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
  const out = await new Function('db', 'arg', `return (${fn})(db, arg)`)(db, arg)
  db.close(); return out
}, { fn: fn.toString(), arg })
const lerTabela = (page, tabela) => idb(page, async (db, t) => new Promise((res) => { const q = db.transaction('rows').objectStore('rows').index('porTabela').getAll(t); q.onsuccess = () => res(q.result.map((x) => x.row)) }), tabela)

async function semear(page) {
  await page.goto(`${base}#/`); await page.waitForTimeout(1500)
  await idb(page, async (db, { dados, capa }) => {
    const tx = db.transaction('rows', 'readwrite'); const st = tx.objectStore('rows')
    for (const [tabela, linhas] of Object.entries(dados)) for (const row of linhas) st.put({ table: tabela, id: row.id, row })
    await new Promise((res) => { tx.oncomplete = res })
    // a Curitiba que o modo local já semeia ganha capa
    const all = await new Promise((res) => { const q = db.transaction('rows').objectStore('rows').index('porTabela').getAll('destinations'); q.onsuccess = () => res(q.result) })
    const c = all.find((x) => x.row.place === 'Curitiba')
    const tx2 = db.transaction('rows', 'readwrite'); tx2.objectStore('rows').put({ ...c, row: { ...c.row, cover_url: capa, cover_source: 'link' } })
    await new Promise((res) => { tx2.oncomplete = res })
  }, { dados, capa: CAPA_CURITIBA })
  await page.reload(); await page.waitForTimeout(2500)
  // o Ilha do Mel foi criado pelo app (sem capa, a Wikipédia está bloqueada): põe uma capa
  await idb(page, async (db, capa) => {
    const all = await new Promise((res) => { const q = db.transaction('rows').objectStore('rows').index('porTabela').getAll('destinations'); q.onsuccess = () => res(q.result) })
    const d = all.find((x) => x.row.place === 'Ilha do Mel')
    const tx = db.transaction('rows', 'readwrite'); tx.objectStore('rows').put({ ...d, row: { ...d.row, cover_url: capa, cover_source: 'link' } })
    await new Promise((res) => { tx.oncomplete = res })
  }, CAPA_ILHA)
  await page.reload(); await page.waitForTimeout(2500)
}

const imgsCarregadas = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, fit: getComputedStyle(i).objectFit, w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height) })), sel)
const semRolagemH = async (page, w) => { const r = await page.evaluate((w) => { const fora = []; if (document.documentElement.scrollWidth > w) for (const el of document.querySelectorAll('#conteudo *')) { const b = el.getBoundingClientRect(); if (b.right > w + 1 && b.width > 0 && !/letra/.test(String(el.className))) fora.push(`${el.tagName} ${String(el.className).slice(0, 60)} ${Math.round(b.right)}`) } return fora.slice(0, 4) }, w); if (r.length) console.log('  fora da tela:', r); return r.length === 0 }

for (const [nome, vp, touch, tema] of [['celular360', { width: 360, height: 780 }, true, 'light'], ['celular390', { width: 390, height: 844 }, true, 'dark'], ['desktop', { width: 1440, height: 900 }, false, 'light'], ['desktop', { width: 1440, height: 900 }, false, 'dark']].filter(([n]) => !process.env.SO || n.startsWith(process.env.SO))) {
  const ctx = await browser.newContext({ viewport: vp, locale: 'pt-BR', hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 })
  await ctx.addInitScript((t) => localStorage.setItem('flyer-tema', t), tema)
  await ctx.route(/wikipedia\.org|wikimedia\.org/, (r) => r.abort())
  const page = await ctx.newPage()
  const tag = `${nome}-${tema}`
  const erros = []
  page.on('pageerror', (e) => erros.push(e.message))
  await semear(page)
  console.log(`\n== ${tag} ==`)

  // 1) vínculos: toda viagem ligada a um destino, sem duplicar o que já existia
  const [viagens, dests] = [await lerTabela(page, 'trips'), await lerTabela(page, 'destinations')]
  confere(viagens.length === 3 && viagens.every((t) => t.destination_id && dests.some((d) => d.id === t.destination_id)), `${tag}: toda viagem ligada a um destino ${JSON.stringify(viagens.map((t) => [t.name, !!t.destination_id]))}`)
  confere(dests.filter((d) => d.place === 'Curitiba').length === 1, `${tag}: Curitiba não foi duplicada`)
  confere(dests.filter((d) => d.place === 'Ilha do Mel').length === 1 && dests.filter((d) => d.place === 'Foz do Iguaçu').length === 1, `${tag}: Ilha do Mel e Foz criados uma vez só`)
  confere(dests.find((d) => d.place === 'Curitiba').cover_url === CAPA_CURITIBA, `${tag}: capa existente de Curitiba preservada`)

  // 2) Visão geral
  await page.goto(`${base}#/`); await page.waitForTimeout(1500)
  const vg = await page.evaluate(() => {
    const t = document.querySelector('#conteudo').innerText
    const pos = ['Próxima viagem', 'Metas ativas', 'Checklist · Ilha do Mel', 'Saldo entre vocês', 'Atividade recente'].map((x) => t.indexOf(x))
    const card = document.querySelector('#conteudo [data-slot=card]')
    const img = card.querySelector('img'); const info = card.querySelector('h2')
    const ib = img?.getBoundingClientRect(), cb = card.getBoundingClientRect(), fb = info?.getBoundingClientRect()
    return { pos, cronograma: /Cronograma/.test(t), ilha: /Ilha do Mel/.test(card.innerText), img: img ? { w: Math.round(ib.width), h: Math.round(ib.height), fit: getComputedStyle(img).objectFit, ok: img.complete && img.naturalWidth > 0, src: img.src.slice(-30) } : null, cardH: Math.round(cb.height), imgAEsquerda: ib && fb ? ib.left > fb.left : null, imgAbaixo: ib && fb ? ib.top > fb.top : null }
  })
  confere(vg.pos.every((p, i) => p >= 0 && (i === 0 || p > vg.pos[i - 1])) && !vg.cronograma, `${tag}: Visão geral na ordem pedida e sem Cronograma ${JSON.stringify(vg.pos)}`)
  confere(vg.ilha && vg.img?.ok && vg.img.fit === 'cover' && vg.img.src.includes('capa=ilha'), `${tag}: Próxima viagem é a Ilha do Mel, com a capa do destino ${JSON.stringify(vg.img)}`)
  if (touch) confere(vg.img.h >= 136 && vg.img.h <= 170 && vg.img.w > vp.width * 0.8, `${tag}: banner no topo do card (140 a 160 px) ${JSON.stringify(vg.img)}`)
  else confere(vg.img.h >= vg.cardH - 30 && !vg.imgAEsquerda, `${tag}: imagem à esquerda, preenchendo a altura do card ${JSON.stringify([vg.img, vg.cardH])}`)
  confere(await semRolagemH(page, vp.width), `${tag}: Visão geral sem rolagem horizontal`)
  await page.screenshot({ path: `${saida}/${tag}-visao-geral.png`, fullPage: true })

  // 3) Viagens
  await page.goto(`${base}#/viagens`); await page.waitForTimeout(1500)
  const vi = await page.evaluate(() => [...document.querySelectorAll('#conteudo ul > li')].map((li) => {
    const img = li.querySelector('[data-capa] img'); const capa = li.querySelector('[data-capa]'); const data = [...li.querySelectorAll('p')].find((p) => /\d{4}/.test(p.textContent) && p.querySelector('svg'))
    const nome = li.querySelector('p.font-semibold'); const caixa = nome?.closest('.overflow-hidden')
    const ib = img?.getBoundingClientRect(), db = data?.getBoundingClientRect(), nb = nome?.getBoundingClientRect(), cb = caixa?.getBoundingClientRect()
    const cp = capa?.getBoundingClientRect(); return { titulo: nome?.textContent, img: cp ? [Math.round(cp.width), Math.round(cp.height)] : null, semFoto: !img, ok: img ? img.complete && img.naturalWidth > 0 : !!capa, nowrap: data ? /nowrap/.test(getComputedStyle(data).whiteSpace + ' ' + getComputedStyle(data).textWrap) : null, dataTxt: data?.textContent + '/' + (data ? getComputedStyle(data).whiteSpace : ''), dataH: db ? Math.round(db.height) : null, mesmaLinha: db && nb ? Math.abs(db.top - nb.top) < 30 && db.top < nb.bottom : null, divisorVisivel: db && cb ? db.left >= cb.left : null, dentro: db && cb ? db.right <= cb.right + 1 : null, linhasDeData: data ? data.getClientRects().length : null }
  }))
  confere(vi.length === 3 && vi.every((v) => v.ok), `${tag}: Viagens com a capa do destino em todos os cards ${JSON.stringify(vi.map((v) => [v.titulo, v.img]))}`)
  confere(vi.every((v) => v.nowrap && v.dataH <= 22 && v.dentro), `${tag}: data nunca quebra (nowrap) e cabe no card ${JSON.stringify(vi.map((v) => [v.dataH, v.dentro, v.nowrap, v.dataTxt]))}`)
  // divisor: só aparece quando a data está na mesma linha do nome; se desceu, o divisor fica fora da vista
  confere(vi.every((v) => v.mesmaLinha === v.divisorVisivel), `${tag}: divisor só aparece com a data na mesma linha ${JSON.stringify(vi.map((v) => [v.mesmaLinha, v.divisorVisivel]))}`)
  if (touch) confere(vi.every((v) => v.img[0] === 88 && v.img[1] >= 112), `${tag}: miniatura 88x112 no celular ${JSON.stringify(vi.map((v) => v.img))}`)
  else confere(vi.every((v) => v.img[0] >= 112 && v.img[1] >= 112), `${tag}: imagem do card no desktop ${JSON.stringify(vi.map((v) => v.img))}`)
  confere(await semRolagemH(page, vp.width), `${tag}: Viagens sem rolagem horizontal`)
  await page.screenshot({ path: `${saida}/${tag}-viagens.png`, fullPage: true })

  // 4) Metas
  await page.goto(`${base}#/metas`); await page.waitForTimeout(1500)
  const me = await page.evaluate(() => [...document.querySelectorAll('#conteudo [data-slot=card]')].map((c) => ({ titulo: c.querySelector('[data-slot=card-title]')?.textContent, img: c.querySelector('img') ? { ok: c.querySelector('img').complete && c.querySelector('img').naturalWidth > 0, src: c.querySelector('img').src.slice(-20), w: Math.round(c.querySelector('img').getBoundingClientRect().width) } : null })))
  confere(me.length === 3 && me.filter((m) => m.img?.ok).length === 2 && me.find((m) => /Reserva/.test(m.titulo)).img === null, `${tag}: metas de viagem com foto do destino e meta geral com ícone ${JSON.stringify(me)}`)
  confere(me.find((m) => /Curitiba/.test(m.titulo)).img.src.includes('capa=curitiba') && me.find((m) => /Ilha/.test(m.titulo)).img.src.includes('capa=ilha'), `${tag}: cada meta mostra a capa do destino da sua viagem`)
  confere(await semRolagemH(page, vp.width), `${tag}: Metas sem rolagem horizontal`)
  await page.screenshot({ path: `${saida}/${tag}-metas.png`, fullPage: true })

  // 5) Mapa
  await page.goto(`${base}#/mapa`); await page.waitForTimeout(2500)
  const marcador = page.locator('[data-lugar$="foz do iguacu"]')
  if (!touch) {
    await marcador.dispatchEvent('pointerenter'); await marcador.hover({ force: true }); await page.waitForTimeout(900)
    const cartao = await imgsCarregadas(page, '[data-slot=hover-card-content] img')
    confere(cartao.length === 1 && cartao[0].ok && cartao[0].src.includes(encodeURIComponent('#339966').slice(0, 6)) || (cartao.length === 1 && /339966/.test(decodeURIComponent(cartao[0].src))), `${tag}: cartão do mapa usa foto horizontal do álbum (Foz sem capa) ${JSON.stringify(cartao.map((c) => decodeURIComponent(c.src).slice(-60)))}`)
    await page.screenshot({ path: `${saida}/${tag}-mapa-hover.png` })
    await page.mouse.move(5, 5); await page.waitForTimeout(500)
    // estável: abrir de novo dá a mesma foto
    await marcador.hover({ force: true }); await page.waitForTimeout(900)
    const de_novo = await imgsCarregadas(page, '[data-slot=hover-card-content] img')
    confere(de_novo.length === 1 && de_novo[0].src === cartao[0].src, `${tag}: a foto do cartão é sempre a mesma`)
  } else {
    await marcador.dispatchEvent('click'); await page.waitForTimeout(1200)
    const folha = await page.evaluate(() => { const d = document.querySelector('[data-slot=drawer-content]'); const b = d?.getBoundingClientRect(); return { aberta: !!d, img: !!d?.querySelector('img'), nome: /Foz do Iguaçu/.test(d?.innerText ?? ''), pais: /Brasil/.test(d?.innerText ?? ''), abrir: !!d && [...d.querySelectorAll('a')].some((a) => /Abrir destino/.test(a.textContent) && /#\/destinos\//.test(a.href)), dentro: b ? b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1 : false, altura: b ? Math.round(b.height) : 0 } })
    confere(folha.aberta && folha.img && folha.nome && folha.pais && folha.abrir && folha.dentro, `${tag}: toque no marcador abre folha com imagem, nome, país e Abrir destino ${JSON.stringify(folha)}`)
    await page.screenshot({ path: `${saida}/${tag}-mapa-folha.png` })
  }

  // 6) trocar a capa de Curitiba (pela interface, só no desktop claro) e ver tudo atualizar sem recarregar; depois restaurar
  if (nome === 'desktop' && tema === 'light') {
    await page.goto(`${base}#/destinos`); await page.waitForTimeout(1200)
    const rotuloCuritiba = page.locator('[aria-label^="Opções de Curitiba"]').first()
    async function trocarPara(url) {
      await rotuloCuritiba.click(); await page.getByText('Trocar foto').first().hover(); await page.waitForTimeout(300)
      await page.getByRole('menuitem', { name: 'Colar link' }).click(); await page.waitForTimeout(400)
      await page.getByLabel('Link da imagem').fill(url); await page.getByRole('button', { name: 'Usar esta foto' }).click(); await page.waitForTimeout(800)
    }
    await trocarPara(CAPA_NOVA)
    await page.goto(`${base}#/metas`); await page.waitForTimeout(800) // navegação interna (sem recarregar o app): estado em memória
    const aposMetas = await page.evaluate(() => [...document.querySelectorAll('#conteudo [data-slot=card] img')].map((i) => i.src.slice(-26)))
    await page.goto(`${base}#/viagens`); await page.waitForTimeout(800)
    const aposViagens = await page.evaluate(() => [...document.querySelectorAll('#conteudo ul > li img')].map((i) => i.src.slice(-26)))
    confere(aposMetas.some((s) => s.includes('capa=nova')) && aposViagens.some((s) => s.includes('capa=nova')), `${tag}: trocar a capa em Destinos atualiza Metas e Viagens na hora ${JSON.stringify([aposMetas, aposViagens])}`)
    const antesIlha = aposViagens.filter((s) => s.includes('capa=ilha')).length
    confere(antesIlha === 1, `${tag}: as outras capas não mudaram`)
    await page.goto(`${base}#/destinos`); await page.waitForTimeout(1000)
    await trocarPara(CAPA_CURITIBA) // restaura
    const dd = await lerTabela(page, 'destinations')
    confere(dd.find((d) => d.place === 'Curitiba').cover_url === CAPA_CURITIBA, `${tag}: capa original de Curitiba restaurada`)
  }
  // ajustes da rodada seguinte
  await page.goto(`${base}#/`); await page.waitForTimeout(1200)
  const topo = await page.evaluate(() => { const h = document.querySelector('header').getBoundingClientRect(); const c = document.querySelector('#conteudo [data-slot=card]').getBoundingClientRect(); const i = document.querySelector('#conteudo [data-slot=card] img')?.getBoundingClientRect(); const t = document.querySelector('#conteudo [data-slot=card] h2').getBoundingClientRect(); return { folga: Math.round(c.top - h.bottom), lateral: Math.round(c.left), imgEsq: i ? i.right <= t.left + 1 : null } })
  if (touch) confere(Math.abs(topo.folga - topo.lateral) <= 2, `${tag}: folga do topo = lateral ${JSON.stringify(topo)}`)
  else confere(topo.imgEsq === true, `${tag}: imagem à esquerda da Próxima viagem no desktop ${JSON.stringify(topo)}`)
  await page.goto(`${base}#/viagens`); await page.waitForTimeout(1200)
  const alt = await page.evaluate(() => [...document.querySelectorAll('#conteudo ul > li')].map((li) => { const c = li.querySelector('[data-capa]').getBoundingClientRect(); const k = li.querySelector('[data-slot=card]').getBoundingClientRect(); return Math.round(k.height - c.height) }))
  confere(alt.every((d) => d >= 22 && d <= 26), `${tag}: foto preenche toda a altura do card ${JSON.stringify(alt)}`)
  await page.goto(`${base}#/metas`); await page.waitForTimeout(1200)
  const altm = await page.evaluate(() => [...document.querySelectorAll('#conteudo [data-slot=card]')].map((k) => { const c = k.querySelector('[data-capa], div[aria-hidden]'); return Math.round(k.getBoundingClientRect().height - c.getBoundingClientRect().height) }))
  confere(altm.every((d) => d >= 22 && d <= 26), `${tag}: foto das metas preenche a altura ${JSON.stringify(altm)}`)
  await page.screenshot({ path: `${saida}/${tag}-metas2.png`, fullPage: true })
  const ilha = (await lerTabela(page, 'trips')).find((t) => t.name === 'Ilha do Mel')
  await page.goto(`${base}#/viagens/${ilha.id}`); await page.waitForTimeout(1200)
  confere(await page.evaluate(() => /Meta do casal/.test(document.querySelector('#conteudo').innerText) || !!document.querySelector('[aria-label="Meta do casal para a viagem"]')), `${tag}: meta aparece dentro da viagem`)
  await page.screenshot({ path: `${saida}/${tag}-viagem.png` })
  const dd = (await lerTabela(page, 'destinations')).find((d) => d.place === 'Curitiba')
  await page.goto(`${base}#/destinos/${dd.id}`); await page.waitForTimeout(1200)
  const det = await page.evaluate(() => { const f = document.querySelector('[data-destino-detalhe]').getBoundingClientRect(); const c = document.querySelector('#conteudo').getBoundingClientRect(); return { fig: Math.round(f.width), cont: Math.round(c.width) } })
  if (touch) confere(Math.abs(det.fig - (det.cont - 32)) <= 2, `${tag}: foto do destino na largura toda ${JSON.stringify(det)}`)
  await page.screenshot({ path: `${saida}/${tag}-destino.png` })
  await page.goto(`${base}#/destinos`); await page.waitForTimeout(1200)
  await page.screenshot({ path: `${saida}/${tag}-destinos.png` })
  await page.goto(`${base}#/recordacoes`); await page.waitForTimeout(1200)
  await page.screenshot({ path: `${saida}/${tag}-recordacoes.png` })
  confere(erros.length === 0, `${tag}: sem erros de página ${erros.join(' | ')}`)
  await ctx.close()
}
await browser.close()
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo')
process.exit(falhas ? 1 : 0)
