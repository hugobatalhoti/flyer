// Regra: dentro de um mesmo bloco, o que começa (ou termina) quase na mesma linha tem que estar exatamente na mesma linha.
// Uso: node scripts/teste-alinhamento.mjs http://localhost:5199/ [demo|espelho] [largura]
import { chromium } from 'playwright-core'
const base = process.argv[2] ?? 'http://localhost:5199/'
const nav = await chromium.launch({ channel: 'msedge' })
const medir = () => {
  const saida = [], vis = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[class*=sr-only], [aria-hidden=true][data-slot=select], .maplibregl-map, .recharts-wrapper, [data-slot=table]')
  const caixa = (e) => { const c = getComputedStyle(e); return c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderLeftWidth) > 0 || /0px 0px 0px 1px/.test(c.boxShadow) }
  // blocos: cards, quadros e a própria página. Cada item pertence ao bloco mais próximo.
  const blocos = [...document.querySelectorAll('#conteudo, #conteudo [data-slot=card], #conteudo [data-testid=plano-do-mes], [role=dialog]')].filter(vis)
  const dono = (e) => { let p = e.parentElement; while (p && !blocos.includes(p)) p = p.parentElement; return p }
  const itens = new Map(blocos.map((b) => [b, []]))
  const por = (e, r, t) => { const b = dono(e); if (b && r.width > 3 && r.height > 3) itens.get(b).push({ e, l: r.left, r: r.right, t: r.top, b: r.bottom, n: t }) }
  for (const b of blocos) for (const e of b.querySelectorAll('*')) {
    if (!vis(e) || dono(e) !== b || getComputedStyle(e).position === 'fixed' || e.closest('.fixed:not([role=dialog])')) continue
    if (e.closest('[data-slot=avatar], [data-numero]') && !e.matches('[data-slot=avatar], [data-numero]')) continue // iniciais e algarismos animados
    const sobreFoto = (() => { const c = b.querySelector('[data-capa]')?.getBoundingClientRect(), r = e.getBoundingClientRect(); return c && !e.matches('[data-capa]') && r.left >= c.left && r.right <= c.right && r.top >= c.top && r.bottom <= c.bottom })()
    if (sobreFoto) continue
    if (e.matches('[data-slot=avatar], [data-numero]')) { por(e, e.getBoundingClientRect(), e.dataset.slot ?? '“valor”'); continue }
    if (e.closest('svg') && e.tagName !== 'svg') continue
    const dentro = e.parentElement.closest('button, [data-slot=badge], [data-slot=avatar], [data-capa], [data-slot=tabs-list], [data-slot=progress], input'), pintado = dentro && b.contains(dentro) && caixa(dentro)
    if (pintado) continue
    if (e.tagName === 'svg' || e.matches('[data-capa]') || (caixa(e) && e !== b)) por(e, e.getBoundingClientRect(), `${e.tagName === 'svg' ? 'ícone' : e.dataset.slot ?? e.dataset.testid ?? (e.matches('[data-capa]') ? 'foto' : e.tagName.toLowerCase())}`)
    for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) { const g = document.createRange(); g.selectNodeContents(n); por(e, g.getBoundingClientRect(), `“${n.data.trim().slice(0, 24)}”`) }
  }
  for (const [b, lista] of itens) {
    const nome = b.id || b.dataset.testid || (b.querySelector('h1,h2,h3,[data-slot=card-title],p')?.innerText ?? '').slice(0, 24)
    for (const [lado, sinal] of [['l', 1], ['r', -1]]) {
      // só o primeiro (ou último) de cada fileira; à direita, só o que tem corpo (barra, quadro, botão), pois texto termina onde acaba
      const pontas = lista.filter((i) => (lado === 'l' || !i.n.startsWith('“')) && !lista.some((o) => o !== i && Math.min(o.b, i.b) - Math.max(o.t, i.t) > 3 && sinal * (o[lado] - i[lado]) < -16))
      pontas.sort((x, y) => x[lado] - y[lado])
      for (let k = 1; k < pontas.length; k++) { const d = pontas[k][lado] - pontas[k - 1][lado]; const naBorda = (i) => i.n === 'foto' && Math.abs(i[lado] - b.getBoundingClientRect()[lado === 'l' ? 'left' : 'right']) < 2 // foto de borda a borda
        if (d > 0.6 && d <= 16 && !naBorda(pontas[k]) && !naBorda(pontas[k - 1])) saida.push(`${lado === 'l' ? 'esquerda' : 'direita'} ${d.toFixed(0)}px · ${pontas[k - 1].n} × ${pontas[k].n} · em ${nome.replace(/\s+/g, ' ')}`) }
    }
  }
  return saida
}
let total = 0
await Promise.all([[1440, 900], [2200, 1100], [390, 844]].filter(([w]) => !process.argv[4] || w === +process.argv[4]).map(async ([width, height]) => {
  const p = await (await nav.newContext({ viewport: { width, height } })).newPage(), achados = new Map()
  p.setDefaultTimeout(15000)
  const olhar = async (onde) => { for (const x of await p.evaluate(medir)) achados.has(x) || achados.set(x, onde) }
  await p.goto(`${base}?${process.argv[3] ?? 'demo'}#/viagens`); await p.waitForTimeout(3000)
  for (const rota of ['/', '/viagens', '/metas', '/destinos', '/acerto', '/recordacoes', 'viagem', 'destino', '/config/perfil', '/config/notificacoes', '/config/aparencia']) {
    if (/^[vd]/.test(rota)) { const l = rota === 'viagem' ? 'viagens' : 'destinos'; await p.goto(`${base}#/${l}`); await p.locator(`#conteudo a[href*="#/${l}/"]`).first().click() } else await p.goto(`${base}#${rota}`)
    await p.waitForTimeout(1300); await olhar(rota)
    if (/^[vd]/.test(rota)) for (const aba of await p.getByRole('tab').all()) { if (!await aba.isVisible()) continue; await aba.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(500); await olhar(rota) }
  }
  total += achados.size
  for (const [x, onde] of achados) console.log(`✗ ${width} ${onde}: ${x}`)
}))
await nav.close()
console.log(total ? `${total} quase alinhados` : '✓ tudo alinhado')
process.exit(total ? 1 : 0)
