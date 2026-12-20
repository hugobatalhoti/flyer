// Regressão do seletor de período no navegador real (Edge). Uso: node scripts/teste-periodo.mjs <url> [celular|desktop]
// Reproduz o bug original: um clique com leve movimento do mouse virava "arrasto" e o clique seguinte reiniciava o intervalo.
import { chromium } from 'playwright-core'
const [base, tam = 'desktop'] = process.argv.slice(2)
const cel = tam === 'celular'
const browser = await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1280, height: 800 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', hasTouch: cel })
const page = await ctx.newPage()
const igual = (a, b, m) => { if (a !== b) throw new Error(`${m}: esperado "${b}", veio "${a}"`) }
await page.goto(`${base}#/viagens`); await page.waitForTimeout(800)
await page.getByRole('button', { name: /Nova viagem/ }).first().click()
const dlg = page.locator('[role=dialog]:has(form)').last()
await dlg.getByLabel('Período').click(); await page.waitForTimeout(300)
const cal = page.locator('[data-slot=calendar] select')
await cal.nth(0).selectOption('2'); await cal.nth(1).selectOption('2027'); await page.waitForTimeout(200)
const botao = (n) => page.locator(`td[data-day="2027-03-${n}"] button`).first()
const rodape = () => page.locator('[aria-live=polite]').last().textContent()

// 1) cliques simples
await botao(26).click(); igual(await rodape(), 'Agora escolha o último dia', 'após o 1º clique')
await botao(29).click(); igual(await rodape(), '26 mar 2027 - 29 mar 2027 (4 dias, 3 noites)', 'após o 2º clique')
// 2) clique com o ponteiro "tremendo" entre dias: não pode virar arrasto nem reduzir o intervalo
const c = await botao(26).boundingBox()
await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.mouse.down()
await page.mouse.move(c.x + c.width / 2 + 2, c.y + c.height / 2 + 2); await page.mouse.up()
await botao(29).click(); igual(await rodape(), '26 mar 2027 - 29 mar 2027 (4 dias, 3 noites)', 'clique com tremor')
// 3) concluir grava no campo
await page.getByRole('button', { name: 'Concluir' }).click(); await page.waitForTimeout(250)
igual((await dlg.getByLabel('Período').textContent()).trim(), '26 mar 2027 - 29 mar 2027 (4 dias, 3 noites)', 'campo')
await browser.close()
console.log(`✓ período ok (${tam})`)
