// Teste no navegador: viagem a Foz cadastrada, estante de Recordações, álbum com varal de polaroids, transição dos Destinos e notificações sem "remover".
// Uso: node scripts/teste-recordacoes.mjs <url> <pasta-capturas> [pasta-com-fotos-de-teste]
import { chromium } from 'playwright-core'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const [base, saida, fotosDir] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const erro = (m) => { falhas++; console.error('✗', m) }
const ok = (m) => console.log('✓', m)

const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: 'pt-BR' })
await ctx.addInitScript(() => localStorage.setItem('flyer-tema', 'dark'))
const page = await ctx.newPage()
const erros = []
page.on('pageerror', (e) => erros.push(e.message))
page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()) })
await page.goto(`${base}#/`); await page.waitForTimeout(2500)

// 1) Viagem de Foz
await page.goto(`${base}#/viagens`); await page.waitForTimeout(900)
await page.screenshot({ path: join(saida, '1-viagens.png') })
const viagens = await page.locator('#conteudo').innerText()
viagens.includes('Foz do Iguaçu') ? ok('viagem de Foz na lista') : erro('Foz não apareceu em Viagens')
await page.getByRole('link', { name: /Foz do Iguaçu/ }).first().click(); await page.waitForTimeout(1200)
await page.screenshot({ path: join(saida, '2-foz-gastos.png'), fullPage: true })
const gastos = await page.locator('#conteudo').innerText()
for (const v of ['388,00', '89,50', '192,00', '84,49']) gastos.includes(v) ? ok(`gasto ${v}`) : erro(`gasto ${v} ausente`)
await page.getByRole('tab', { name: 'Acerto de contas' }).click(); await page.waitForTimeout(900)
;(await page.locator('#conteudo').innerText()).includes('Tudo certo') ? ok('acerto em zero') : erro('acerto não está em zero')

// 2) Destinos: card sempre com época e valor; transição para dentro
await page.goto(`${base}#/destinos`); await page.waitForTimeout(1500)
await page.screenshot({ path: join(saida, '3-destinos.png') })
const dest = await page.locator('#conteudo').innerText()
dest.includes('Qualquer época') && dest.includes('Sem estimativa') ? ok('cards com época e valor mesmo sem dados') : erro('cards sem os textos padrão')
await page.evaluate(() => sessionStorage.setItem('flyer:destinos-filtros', JSON.stringify({ status: ['visitado'] })))
await page.reload(); await page.waitForTimeout(1500)
await page.screenshot({ path: join(saida, '3b-destinos-visitados.png') })
await page.getByRole('link', { name: /Foz do Iguaçu/ }).first().click()
await page.waitForTimeout(250); await page.screenshot({ path: join(saida, '4-transicao-meio.png') })
await page.waitForTimeout(1200); await page.screenshot({ path: join(saida, '5-destino-dentro.png') })
const prop = await page.evaluate(() => { const i = document.querySelector('[data-capa] img'); const r = i?.getBoundingClientRect(); return r ? r.width / r.height : 0 })
Math.abs(prop - 16 / 9) < 0.05 ? ok('foto do destino em 16:9, igual ao card') : erro(`proporção da foto ${prop.toFixed(2)}`)

// 3) Recordações
await page.goto(`${base}#/recordacoes`); await page.waitForTimeout(1600)
await page.screenshot({ path: join(saida, '6-estante.png') })
await page.getByRole('button', { name: /Abrir o livro Foz do Iguaçu/ }).hover(); await page.waitForTimeout(400)
await page.screenshot({ path: join(saida, '7-estante-hover.png') })
await page.getByRole('button', { name: /Abrir o livro Foz do Iguaçu/ }).click(); await page.waitForTimeout(2200)
await page.screenshot({ path: join(saida, '8-livro-vazio.png') })
if (fotosDir) {
  const arqs = readdirSync(fotosDir).filter((f) => /\.(jpe?g|png)$/i.test(f)).map((f) => join(fotosDir, f))
  await page.locator('input[type=file]').setInputFiles([...arqs, ...arqs, ...arqs])
  await page.waitForTimeout(3500)
  await page.screenshot({ path: join(saida, '9-livro-fotos.png'), fullPage: true })
  const n = await page.locator('.polaroid').count()
  n >= arqs.length * 3 ? ok(`${n} polaroids no varal`) : erro(`só ${n} polaroids`)
  await page.getByRole('button', { name: 'Próxima foto' }).click(); await page.waitForTimeout(900)
  await page.screenshot({ path: join(saida, '10-livro-proxima.png') })
  await page.locator('.polaroid').nth(1).click({ force: true }); await page.waitForTimeout(500)
  await page.screenshot({ path: join(saida, '11-foto-grande.png') })
  await page.keyboard.press('Escape')
}

// 4) Notificações: só ler
await page.goto(`${base}#/`); await page.waitForTimeout(800)
await page.getByRole('button', { name: /^Notificações/ }).click(); await page.waitForTimeout(500)
;(await page.getByRole('button', { name: 'Remover notificação' }).count()) === 0 ? ok('notificações sem botão de remover') : erro('ainda existe remover notificação')
await page.screenshot({ path: join(saida, '12-notificacoes.png') })

await page.screenshot({ path: join(saida, '13-fim.png') })
if (erros.length) erro(`erros no console: ${[...new Set(erros)].slice(0, 5).join(' | ')}`)
await browser.close()
process.exit(falhas ? 1 : 0)
