import { chromium } from 'playwright-core'
const [base, saida] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const confere = (c, m) => { if (c) console.log('✓', m); else { falhas++; console.error('✗', m) } }
for (const [nome, vp] of [['celular', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: nome === 'celular', isMobile: nome === 'celular' })
  const page = await ctx.newPage()
  await page.goto(`${base}#/`); await page.waitForTimeout(2000)
  await page.evaluate(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('flyer', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const agora = new Date().toISOString()
    const row = { id: '00000000-0000-4000-8000-000000000009', created_at: agora, updated_at: agora, name: 'Porto Rico', place: 'San Juan', country_code: 'PR', start_date: '2025-05-01', end_date: '2025-05-08', destination_id: null, budget: 0, currency: 'USD', approx_total: 9000, checklist_seeded: true, latitude: 18.4, longitude: -66.1, coords_ok: true, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null, status: 'concluida' }
    const tx = db.transaction('rows', 'readwrite'); tx.objectStore('rows').put({ table: 'trips', id: row.id, row }); await new Promise((r) => { tx.oncomplete = r })
  })
  await page.reload(); await page.waitForTimeout(2500)
  await page.goto(`${base}#/viagens/00000000-0000-4000-8000-000000000009`); await page.waitForTimeout(1500)
  await page.getByRole('button', { name: /editar ou excluir viagem/i }).click(); await page.waitForTimeout(800)
  confere(await page.getByText('Foto de capa').first().isVisible(), `${nome}: bloco Foto de capa aparece em viagem concluída`)
  await page.getByRole('button', { name: /colar link/i }).click()
  await page.getByLabel('Link da imagem').fill(`${base}icons/icon-512.png?capa=pr`)
  await page.getByRole('button', { name: /^usar$/i }).click(); await page.waitForTimeout(1200)
  const src = await page.evaluate(() => [...document.querySelectorAll('[data-capa] img')].map((i) => i.currentSrc))
  confere(src.some((s) => s.includes('capa=pr')), `${nome}: capa trocada por link`)
  await page.screenshot({ path: `${saida}/${nome}.png` })
  await ctx.close()
}
await b.close(); process.exit(falhas ? 1 : 0)
