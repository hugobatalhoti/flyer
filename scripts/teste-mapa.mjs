// Teste do mapa no navegador: o marcador de Foz do Iguaçu precisa ficar DENTRO do polígono do Brasil em qualquer zoom.
// Uso: node scripts/teste-mapa.mjs <url> <pasta-capturas>
import { chromium } from 'playwright-core'

const [base, saida] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const erro = (m) => { falhas++; console.error('✗', m) }

for (const tam of ['desktop', 'celular']) for (const tema of ['light', 'dark']) {
  const celular = tam === 'celular'
  const ctx = await browser.newContext({ viewport: celular ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: 1.5, locale: 'pt-BR', hasTouch: celular })
  await ctx.addInitScript((t) => localStorage.setItem('flyer-tema', t), tema)
  const page = await ctx.newPage()
  await page.goto(`${base}#/`); await page.waitForTimeout(800)
  // Viagem concluída em Foz do Iguaçu (coordenadas corretas: -25,55; -54,58), direto no banco local
  await page.evaluate(() => new Promise((ok, no) => {
    const req = indexedDB.open('flyer')
    req.onerror = () => no(req.error)
    req.onsuccess = () => {
      const agora = new Date().toISOString()
      const tx = req.result.transaction('rows', 'readwrite')
      tx.objectStore('rows').put({ table: 'trips', id: 'teste-foz', row: { id: 'teste-foz', created_at: agora, updated_at: agora, name: 'Foz do Iguaçu', destination_id: null, place: 'Foz do Iguaçu', country_code: 'BR', latitude: -25.55, longitude: -54.58, coords_ok: true, start_date: '2026-01-10', end_date: '2026-01-14', budget: 0, currency: 'BRL', status: 'concluida', approx_total: 1000 } })
      tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error)
    }
  }))
  await page.goto(`${base}#/mapa`); await page.reload(); await page.waitForTimeout(1500)
  const marcador = page.locator('[data-lugar^="BR:foz"]')
  await marcador.first().waitFor({ timeout: 15000 })

  /** O centro do marcador, na tela, está dentro do polígono do Brasil? (isPointInFill no próprio SVG, com a matriz da tela) */
  const dentro = (seletor = 'path[data-pais="BR"]') => page.evaluate((seletor) => {
    const svg = document.querySelector('svg[role=presentation]')
    const c = document.querySelector('[data-lugar^="BR:foz"] [data-centro]')
    const brasil = [...document.querySelectorAll(seletor)]
    const m = c.getScreenCTM()
    const pt = svg.createSVGPoint(); pt.x = c.cx.baseVal.value; pt.y = c.cy.baseVal.value
    const naTela = pt.matrixTransform(m)
    return brasil.some((p) => {
      const q = svg.createSVGPoint(); const inv = p.getScreenCTM().inverse()
      const local = new DOMPoint(naTela.x, naTela.y).matrixTransform(inv)
      q.x = local.x; q.y = local.y
      return p.isPointInFill(q)
    })
  }, seletor)

  for (const alvo of [1, 2, 4, 8]) {
    // aproxima com o botão (o marcador acompanha); depois verifica
    let k = Number(await page.locator('[data-zoom]').first().getAttribute('data-zoom'))
    for (let i = 0; i < 12 && k < alvo * 0.98; i++) {
      await page.getByRole('button', { name: 'Aproximar' }).click(); await page.waitForTimeout(330)
      k = Number(await page.locator('[data-zoom]').first().getAttribute('data-zoom'))
    }
    if (!(await dentro())) erro(`${tam}/${tema}: marcador de Foz FORA do Brasil com zoom ${k.toFixed(2)}`)
    else console.log(`✓ ${tam}/${tema}: Foz dentro do Brasil com zoom ${k.toFixed(2)}`)
    if (k >= 2) {
      // as divisões dos estados carregam ao aproximar; o marcador de Foz tem de ficar dentro do Paraná
      await page.locator('path[data-estado="PR"]').waitFor({ state: 'attached', timeout: 10000 })
      if (!(await dentro('path[data-estado="PR"]'))) erro(`${tam}/${tema}: marcador de Foz FORA do Paraná com zoom ${k.toFixed(2)}`)
      else console.log(`✓ ${tam}/${tema}: Foz dentro do Paraná com zoom ${k.toFixed(2)}`)
    }
    if (k >= 5 && !(await page.locator('[data-camada=estados] text', { hasText: /^PR$/ }).count())) erro(`${tam}/${tema}: a sigla PR não aparece com zoom alto (${k.toFixed(2)})`)
    await page.screenshot({ path: `${saida}/mapa-${tam}-${tema}-zoom${alvo}.png` })
  }
  if (tam === 'desktop') {
    // Tooltip com o nome do estado ao passar o mouse
    await page.getByRole('button', { name: 'Restaurar visão geral' }).click(); await page.waitForTimeout(700)
    await page.getByRole('button', { name: 'Aproximar' }).click(); await page.waitForTimeout(400); await page.getByRole('button', { name: 'Aproximar' }).click(); await page.waitForTimeout(500)
    const alvo = await page.evaluate(() => {
      const g = document.querySelector('svg[role=presentation]').getBoundingClientRect()
      for (const sigla of ['MT', 'GO', 'MG', 'BA', 'TO', 'PA', 'AM']) {
        const p = document.querySelector(`path[data-estado="${sigla}"]`); if (!p) continue
        const r = p.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2
        if (x > g.x + 20 && x < g.right - 60 && y > g.y + 20 && y < g.bottom - 20 && document.elementFromPoint(x, y) === p) return { x, y, sigla }
      }
      return null
    })
    if (!alvo) erro('nenhum estado visível para o teste do tooltip')
    else { await page.mouse.move(alvo.x, alvo.y); await page.waitForTimeout(900)
      const dica = await page.getByRole('tooltip').first().innerText().catch(() => '')
      if (!dica) erro(`sem tooltip ao passar o mouse em ${alvo.sigla}`); else console.log(`✓ tooltip do estado ${alvo.sigla}: ${dica}`) }
    if (await page.locator('main [role=progressbar]').count()) erro('ainda há barras de progresso na página do mapa')
  }
  await ctx.close()
}
await browser.close()
if (falhas) { console.error(`${falhas} falha(s)`); process.exit(1) }
console.log('Mapa ok')
