// Tudo que se clica: mostra a mãozinha, não está coberto por outro elemento e não tem o fundo cortado pelo card.
// Uso: node scripts/teste-clicaveis.mjs http://localhost:5199/ [demo|espelho] [largura]
import { chromium } from 'playwright-core'
const base = process.argv[2] ?? 'http://localhost:5199/'
const nav = await chromium.launch({ channel: 'msedge' })
const medir = async () => {
  const r = []; let n = 0
  const camada = document.querySelector('[role=dialog], [role=menu], [role=listbox]') ?? document
  for (const e of camada.querySelectorAll('button, a[href], [role=tab], [role=radio], [role=switch], [role=checkbox], [role^=menuitem], [role=option], summary')) {
    if (e.closest('[class*=sr-only], .maplibregl-map, [aria-hidden=true]') || e.disabled || e.getAttribute('aria-disabled') === 'true' || !e.checkVisibility({ visibilityProperty: true })) continue
    const c = getComputedStyle(e); if (c.pointerEvents === 'none' || !e.offsetWidth) continue
    n++
    const nome = `“${(e.getAttribute('aria-label') ?? e.innerText ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}”`
    if (!/pointer|grab|resize/.test(c.cursor)) r.push(`sem mãozinha (${c.cursor}): ${nome}`)
    e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await new Promise((ok) => setTimeout(ok, 15))
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, topo = document.elementFromPoint(x, y)
    if (x > 0 && y > 0 && x < innerWidth && y < innerHeight && topo && !e.contains(topo) && !topo.contains(e) && !topo.closest('header, nav, .fixed')) r.push(`coberto por ${topo.tagName.toLowerCase()}.${String(topo.className).slice(0, 40)}: ${nome}`)
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const o = getComputedStyle(p); if (o.overflowX !== 'hidden' && o.overflowX !== 'clip') continue
      const q = p.getBoundingClientRect()
      if (b.right > q.right + 0.5 || b.left < q.left - 0.5) { r.push(`cortado na lateral: ${nome}`); break }
    }
  }
  return { r, n }
}
let total = 0, vistos = 0
await Promise.all([[1440, 900], [390, 844]].filter(([w]) => !process.argv[4] || w === +process.argv[4]).map(async ([width, height]) => {
  const p = await (await nav.newContext({ viewport: { width, height } })).newPage(), achados = new Map()
  p.setDefaultTimeout(15000)
  const olhar = async (onde) => { const { r, n } = await p.evaluate(medir); vistos += n; for (const x of r) achados.has(x) || achados.set(x, onde) }
  await p.goto(`${base}?${process.argv[3] ?? 'demo'}#/viagens`); await p.waitForTimeout(3000)
  for (const rota of ['/', '/viagens', '/metas', '/destinos', '/acerto', '/recordacoes', 'viagem', 'destino', '/config/perfil', '/config/notificacoes', '/config/aparencia']) {
    if (/^[vd]/.test(rota)) { const l = rota === 'viagem' ? 'viagens' : 'destinos'; await p.goto(`${base}#/${l}`); await p.locator(`#conteudo a[href*="#/${l}/"]`).first().click() } else await p.goto(`${base}#${rota}`)
    await p.waitForTimeout(900); await olhar(rota)
    if (/^[vd]/.test(rota)) for (const aba of await p.getByRole('tab').all()) { if (!await aba.isVisible()) continue; await aba.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(400); await olhar(rota) }
    if (rota === '/metas') for (const abre of [/^Opções da meta/, 'Detalhes', 'Nova meta']) { await p.getByRole('button', { name: abre }).first().click(); await p.waitForTimeout(500); await olhar(`${rota} ${abre}`); await p.keyboard.press('Escape'); await p.waitForTimeout(500) }
  }
  total += achados.size
  for (const [x, onde] of achados) console.log(`✗ ${width} ${onde}: ${x}`)
}))
await nav.close()
console.log(`${vistos} botões e links conferidos, ${total} com problema`)
process.exit(total ? 1 : 0)
