// Regra do raio concêntrico: o que fica no canto de um card tem raio = raio do card − distância até a borda, com margens iguais.
// Uso: node scripts/teste-raio.mjs http://localhost:5199/ (servidor local com ?demo)
import { chromium } from 'playwright-core'
const base = process.argv[2] ?? 'http://localhost:5199/'
const nav = await chromium.launch({ channel: 'msedge' })
let erros = 0
export const medir = () => {
  const r0 = (e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)
  const lista = [], visivel = (e) => { const c = getComputedStyle(e); return (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderTopWidth) > 0 || e.matches('[data-capa]')) && e.offsetWidth > 24 && e.offsetHeight > 24 }
  const caixas = [...document.querySelectorAll('main *, [role=dialog] *')].filter((e) => e instanceof HTMLElement && parseFloat(getComputedStyle(e).borderTopLeftRadius) > 0 && visivel(e))
  for (const el of caixas) {
    let pai = el.parentElement
    while (pai && !caixas.includes(pai)) pai = pai.parentElement
    if (!pai || (r0(el) >= el.offsetWidth / 2 && r0(el) >= el.offsetHeight / 2)) continue // círculo não tem canto
    const a = pai.getBoundingClientRect(), b = el.getBoundingClientRect(), R = parseFloat(getComputedStyle(pai).borderTopLeftRadius), r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius), b.height / 2)
    const d = { c: b.top - a.top, b: a.bottom - b.bottom, e: b.left - a.left, d: a.right - b.right }
    for (const [y, x] of [['c', 'e'], ['c', 'd'], ['b', 'e'], ['b', 'd']]) {
      if (d[y] >= R || d[x] >= R || d[y] < 0 || d[x] < 0) continue // longe do canto: não conversa com a curva do card
      const nome = `${el.dataset.testid ?? el.dataset.capa ?? el.dataset.slot ?? el.tagName} "${(el.innerText ?? '').trim().slice(0, 18).replace(/\s+/g, ' ')}" em ${pai.dataset.testid ?? pai.dataset.slot ?? pai.tagName}`
      if (Math.abs(d[y] - d[x]) > 1.5) lista.push(`margens ${Math.round(d[y])} e ${Math.round(d[x])}: ${nome}`)
      else if (Math.abs(r - (R - d[x])) > 1.5) lista.push(`raio ${r}, deveria ser ${R - d[x]}: ${nome}`)
    }
  }
  return [...new Set(lista)]
}
await Promise.all([[2500, 1100], [1440, 900], [390, 844]].map(async ([width, height]) => {
  const p = await (await nav.newContext({ viewport: { width, height } })).newPage()
  p.setDefaultTimeout(20000)
  await p.goto(`${base}?${process.argv[3] ?? 'demo'}#/viagens`); await p.waitForTimeout(3500)
  for (const rota of ['/', '/viagens', '/metas', '/destinos', '/acerto', '/recordacoes', 'viagem', 'destino', '/config/notificacoes']) {
    if (rota === 'viagem') { await p.goto(`${base}#/viagens`); await p.locator('main a[href*="#/viagens/"]').first().click() }
    else if (rota === 'destino') { await p.goto(`${base}#/destinos`); await p.locator('main a[href*="#/destinos/"]').first().click() }
    else await p.goto(`${base}#${rota}`)
    await p.waitForTimeout(1300)
    const ruins = await p.evaluate(medir); erros += ruins.length
    console.log(`${ruins.length ? '✗' : '✓'} ${width} ${rota}${ruins.length ? `\n    ${ruins.join('\n    ')}` : ''}`)
  }
}))
await nav.close()
process.exit(erros ? 1 : 0)
