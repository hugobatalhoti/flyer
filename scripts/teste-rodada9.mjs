// Teste no navegador da rodada 9: transição da foto (ida, volta e botão do navegador), detalhe em duas colunas, estante, filtros, atividades e toasts.
// Uso: node scripts/teste-rodada9.mjs <url> <pasta-capturas>
import { chromium } from 'playwright-core'
import { join } from 'node:path'

const [base, saida] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const erro = (m) => { falhas++; console.error('✗', m) }
const ok = (m) => console.log('✓', m)
const vt = async (p) => { for (let i = 0; i < 28; i++) { if (await p.evaluate(() => document.getAnimations().some((a) => String(a.effect?.pseudoElement ?? '').startsWith('::view-transition')))) return true; await p.waitForTimeout(25) } return false }

for (const [nome, vp] of [['desktop', { width: 1440, height: 900 }], ['celular', { width: 360, height: 780 }]]) for (const tema of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: vp, locale: 'pt-BR', hasTouch: nome === 'celular' })
  await ctx.addInitScript((t) => { localStorage.setItem('flyer-tema', t); sessionStorage.setItem('flyer:destinos-filtros', JSON.stringify({ status: ['visitado', 'sonho'] })) }, tema)
  const page = await ctx.newPage()
  const tag = `${nome}-${tema}`
  await page.goto(`${base}#/`); await page.waitForTimeout(2500)

  // Destinos + transição
  await page.goto(`${base}#/destinos`); await page.waitForTimeout(1500)
  await page.screenshot({ path: join(saida, `${tag}-1-destinos.png`) })
  await page.getByRole('button', { name: /Filtrar/ }).click(); await page.waitForTimeout(500)
  await page.screenshot({ path: join(saida, `${tag}-2-filtro.png`) })
  const sobrepostos = await page.evaluate(() => { const c = document.querySelector('[data-slot=popover-content]'); if (!c) return 'sem popover'; const f = [...c.children].map((e) => e.getBoundingClientRect()); return f.some((a, i) => f.slice(i + 1).some((b) => a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right)) ? 'sobrepostos' : 'ok' })
  sobrepostos === 'ok' ? ok(`${tag}: filtro sem sobreposição`) : erro(`${tag}: filtro ${sobrepostos}`)
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  if (nome === 'desktop' && tema === 'dark') {
    await page.getByRole('link', { name: /Foz do Iguaçu/ }).first().click()
    await page.waitForTimeout(120)
    ;(await vt(page)) ? ok('ida: transição em andamento') : erro('ida sem transição')
    await page.screenshot({ path: join(saida, `${tag}-3-ida-meio.png`) })
    await page.waitForTimeout(900)
    await page.screenshot({ path: join(saida, `${tag}-4-detalhe.png`) })
    const lado = await page.evaluate(() => { const f = document.querySelector('[data-destino-detalhe]')?.getBoundingClientRect(); const t = document.querySelector('[role=tablist]')?.getBoundingClientRect(); return f && t ? t.left >= f.right - 1 : false })
    lado ? ok('detalhe: foto à esquerda e informações à direita') : erro('detalhe não está em duas colunas')
    await page.goBack()
    ;(await vt(page)) ? ok('volta do navegador: transição em andamento') : erro('volta do navegador sem transição')
    await page.screenshot({ path: join(saida, `${tag}-5-volta-meio.png`) })
    await page.waitForTimeout(900)
    await page.getByRole('link', { name: /Foz do Iguaçu/ }).first().click(); await page.waitForTimeout(1200)
    await page.locator('#conteudo').getByRole('link', { name: 'Destinos', exact: true }).click(); await page.waitForTimeout(100)
    ;(await vt(page)) ? ok('volta pelo botão: transição em andamento') : erro('botão voltar sem transição')
    await page.waitForTimeout(900)
  }

  // Estante
  await page.goto(`${base}#/recordacoes`); await page.waitForTimeout(2200)
  await page.screenshot({ path: join(saida, `${tag}-6-estante.png`) })

  // Visão geral: atividades
  await page.goto(`${base}#/`); await page.waitForTimeout(1500)
  const n = await page.locator('[data-testid=atividades] > li').count()
  n <= 6 ? ok(`${tag}: ${n} atividades`) : erro(`${tag}: ${n} atividades`)
  await page.locator('[data-testid=atividades]').scrollIntoViewIfNeeded().catch(() => {})
  await page.screenshot({ path: join(saida, `${tag}-7-visao.png`), fullPage: true })

  // Toast
  await page.evaluate(() => document.querySelector('button[aria-label^="Atualizar"]')?.click())
  await page.waitForTimeout(600)
  await page.screenshot({ path: join(saida, `${tag}-8-toast.png`) })
  ;(await page.locator('[data-sonner-toast] [data-close-button]').count()) === 0 ? ok(`${tag}: toast sem botão de fechar`) : erro('toast com botão de fechar')

  // Mapa: pré-visualização
  await page.goto(`${base}#/mapa`); await page.waitForTimeout(2000)
  const marcador = page.locator('[data-lugar]').first()
  if (nome === 'desktop') await marcador.hover({ force: true }); else await marcador.click({ force: true })
  await page.waitForTimeout(900)
  await page.screenshot({ path: join(saida, `${tag}-9-mapa.png`) })
  ;(await page.getByRole('link', { name: 'Ver recordações' }).count()) > 0 ? ok(`${tag}: pré-visualização do mapa`) : erro(`${tag}: sem pré-visualização no mapa`)
  await ctx.close()
}
await browser.close()
process.exit(falhas ? 1 : 0)
