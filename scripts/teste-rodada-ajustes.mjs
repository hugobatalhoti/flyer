import { chromium } from 'playwright-core'
const [base, saida] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const confere = (c, m) => { if (c) console.log('✓', m); else { falhas++; console.error('✗', m) } }
const agora = new Date().toISOString()
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const R = (n, o) => ({ id: id(n), created_at: agora, updated_at: agora, ...o })
const dados = {
  trips: [R(1, { name: 'Porto Rico', place: 'San Juan', country_code: 'PR', start_date: '2026-12-21', end_date: '2026-12-21', destination_id: null, budget: 0, currency: 'BRL', approx_total: null, checklist_seeded: true, latitude: 18.4, longitude: -66.1, coords_ok: true, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null, status: 'concluida' })],
  goals: [R(40, { kind: 'financeira_viagem', title: 'Viagem: Porto Rico', target_amount: 478, target_quantity: null, deadline: '2026-12-21', year: null, trip_id: id(1), destination_id: null, status: 'concluida', scope: 'casal', base_amount: 478, planned_costs: {} }), R(41, { kind: 'financeira_geral', title: 'Reserva de viagens', target_amount: 5000, target_quantity: null, deadline: '2027-06-01', year: null, trip_id: null, destination_id: null, status: 'ativa', scope: 'casal', base_amount: 5000, planned_costs: {} })],
  goals_extra: [],
  goal_contributions: [R(50, { goal_id: id(40), person: 'hugo', amount: 239, contributed_on: '2026-12-21', note: '' }), R(51, { goal_id: id(40), person: 'cecilia', amount: 239, contributed_on: '2026-12-21', note: '' })],
  expenses: [R(60, { trip_id: id(1), amount: 180, currency: 'BRL', exchange_rate: 1, category: 'passeios', spent_on: '2026-12-22', description: 'AquaPark', paid_by: 'cecilia', share_hugo: 0, receipt_path: null })],
}
async function semear(page) {
  await page.goto(`${base}#/`); await page.waitForTimeout(1800)
  await page.evaluate(async (dados) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('flyer', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const tx = db.transaction('rows', 'readwrite'); const st = tx.objectStore('rows')
    for (const [t, ls] of Object.entries(dados)) for (const row of ls) st.put({ table: t, id: row.id, row })
    await new Promise((r) => { tx.oncomplete = r })
  }, dados)
  await page.reload(); await page.waitForTimeout(2500)
}
const ctx = await b.newContext({ viewport: { width: 1100, height: 560 } })
const page = await ctx.newPage()
await semear(page)
// abas
await page.goto(`${base}#/viagens/${id(1)}`); await page.waitForTimeout(1500)
const abas = await page.getByRole('tab').allInnerTexts()
confere(abas.join('|') === 'Gastos|Acerto de contas|Roteiro|Checklist|Orçamento', `ordem das abas: ${abas.join(' / ')}`)
// formulário de gasto
await page.getByRole('button', { name: /registrar gasto/i }).first().click(); await page.waitForTimeout(600)
confere(await page.getByLabel('Descrição').isVisible(), 'descrição visível junto do valor (sem abrir detalhes)')
await page.screenshot({ path: `${saida}/gasto-novo.png` })
await page.getByRole('button', { name: /mais detalhes/i }).click()
confere(await page.getByLabel('Minha parte (%)').inputValue() === '100', 'minha parte padrão 100 para quem está logado (Hugo)')
await page.getByRole('combobox', { name: /quem pagou/i }).click(); await page.getByRole('option').nth(1).click()
confere(await page.getByLabel('Minha parte (%)').inputValue() === '0', 'se outra pessoa pagou, minha parte = 0')
await page.keyboard.press('Escape'); await page.waitForTimeout(400)
// metas
await page.goto(`${base}#/metas`); await page.waitForTimeout(1500)
await page.screenshot({ path: `${saida}/metas.png` })
await page.getByRole('tab', { name: /concluídas/i }).click(); await page.waitForTimeout(500)
await page.getByRole('button', { name: /detalhes/i }).first().click(); await page.waitForTimeout(700)
const sobra = await page.evaluate(() => { const d = document.querySelector('[role=dialog] .overflow-y-auto'); return d ? d.scrollHeight - d.clientHeight : -1 })
confere(sobra <= 0, `modal da meta sem rolagem (sobra ${sobra}px)`)
await page.screenshot({ path: `${saida}/meta-detalhes.png` })
await b.close(); process.exit(falhas ? 1 : 0)
