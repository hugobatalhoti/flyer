// Regra: toda medida em múltiplos de 4 px (fonte, linha, padding, margem, gap, raio, ícones e controles).
// Uso: node scripts/teste-medidas.mjs http://localhost:5199/ [demo|espelho]
import { chromium } from 'playwright-core'
const base = process.argv[2] ?? 'http://localhost:5199/'
const nav = await chromium.launch({ channel: 'msedge' })
const achados = new Map()
const medir = () => {
  const r = [], ruim = (v) => /px$/.test(v) && Math.abs(parseFloat(v) / 4 - Math.round(parseFloat(v) / 4)) > 0.02
  for (const e of document.querySelectorAll('body *')) {
    if (!e.getClientRects().length || e.closest('.leaflet-container, .maplibregl-map, .recharts-surface, [class*=sr-only], .size-px, [data-sonner-toaster]') || (e.closest('svg') && e.tagName !== 'svg')) continue
    const c = getComputedStyle(e); if (c.position === 'absolute' && e.offsetWidth <= 1) continue // só para leitor de tela
    const cls = String(e.getAttribute('class') ?? ''), nome = `${e.tagName.toLowerCase()}[${e.dataset.slot ?? ''}] ${cls.slice(0, 90)}${e.tagName === 'svg' ? e.parentElement.outerHTML.slice(0, 160) : ''}`
    if (c.margin === '-1px') continue // campo escondido que acompanha o seletor
    const ver = (p, v = c[p]) => { if (ruim(v)) r.push(`${p} ${v} · ${nome}`) }
    if (e.tagName !== 'svg') { if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) { ver('fontSize'); ver('lineHeight') }
      for (const l of ['Top', 'Right', 'Bottom', 'Left']) { ver(`padding${l}`); if (!/m[xtblry]?-auto/.test(cls)) ver(`margin${l}`) }
      ver('rowGap'); ver('columnGap'); if (!/%/.test(c.borderTopLeftRadius) && parseFloat(c.borderTopLeftRadius) < 100) { ver('borderTopLeftRadius'); ver('borderBottomRightRadius') } }
    if (e.tagName === 'svg' || e.matches('button:not(.group\\/novo), input, [data-slot=badge], [data-slot=avatar], [data-slot=progress]')) ver('altura', `${e.offsetHeight ?? e.getBoundingClientRect().height}px`)
  }
  return r
}
const larguras = [[1440, 900], [390, 844]].filter(([w]) => !process.argv[4] || w === +process.argv[4])
await Promise.all(larguras.map(async ([width, height]) => {
  const p = await (await nav.newContext({ viewport: { width, height } })).newPage()
  p.setDefaultTimeout(15000); let ultimo = ''
  p.on('crash', () => console.log('navegador caiu em', ultimo))
  const olhar = async (onde) => { ultimo = `${width} ${onde}`; for (const x of await p.evaluate(medir)) achados.set(x, `${width} ${onde}`); const l = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (l > 0) achados.set(`rolagem lateral de ${l}px`, `${width} ${onde}`) }
  await p.goto(`${base}?${process.argv[3] ?? 'demo'}#/viagens`); await p.waitForTimeout(3000)
  for (const rota of ['/', '/viagens', '/metas', '/destinos', '/acerto', '/recordacoes', '/mapa', 'viagem', 'destino', '/config/notificacoes', '/config/perfil']) {
    if (/^[vd]/.test(rota)) { await p.goto(`${base}#/${rota === 'viagem' ? 'viagens' : 'destinos'}`); await p.locator(`main a[href*="#/${rota === 'viagem' ? 'viagens' : 'destinos'}/"]`).first().click() } else await p.goto(`${base}#${rota}`)
    await p.waitForTimeout(900); await olhar(rota)
    if (/^[vd]/.test(rota)) for (const aba of await p.getByRole('tab').all()) { if (!await aba.isVisible()) continue; const nome = await aba.innerText({ timeout: 1000 }).catch(() => ''); await aba.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(400); await olhar(`${rota} · ${nome}`) }
    const abrir = { '/metas': 'Nova meta', '/viagens': 'Nova viagem' }[rota]
    if (abrir) { await p.getByRole('button', { name: abrir }).first().click(); await p.waitForTimeout(600); await olhar(abrir); await p.keyboard.press('Escape'); await p.waitForTimeout(400) }
  }
}))
await nav.close()
for (const [x, onde] of achados) console.log(`✗ ${onde}: ${x}`)
console.log(achados.size ? `${achados.size} medidas fora` : '✓ tudo em múltiplos de 4')
process.exit(achados.size ? 1 : 0)
