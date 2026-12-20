// Confere que os números animados terminam no valor certo (e não presos no zero) no servidor de desenvolvimento (StrictMode).
import { chromium } from 'playwright-core'
const base = process.argv[2] ?? 'http://localhost:5173/'
const browser = await chromium.launch({ channel: 'msedge' })
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })).newPage()
const dialogo = () => page.locator('[role=dialog]:has(form)').last()
await page.goto(`${base}#/viagens`); await page.waitForTimeout(800)
await page.getByRole('button', { name: /Nova viagem/ }).first().click()
await dialogo().getByLabel('País').click()
await page.getByPlaceholder('Buscar país…').fill('Brasil'); await page.getByRole('option', { name: /Brasil/ }).first().click()
await dialogo().getByLabel('Lugar').fill('Curitiba'); await dialogo().getByLabel('Nome da viagem').fill('Curitiba')
await dialogo().getByLabel('Período').click(); await page.waitForTimeout(300)
const cal = page.locator('[data-slot=calendar] select')
await cal.nth(0).selectOption('2'); await cal.nth(1).selectOption('2027'); await page.waitForTimeout(200)
await page.locator('td[data-day="2027-03-26"] button').first().click(); await page.locator('td[data-day="2027-03-29"] button').first().click()
await page.getByRole('button', { name: 'Concluir' }).click(); await page.waitForTimeout(250)
await dialogo().getByLabel(/Gasto total aproximado/).fill('4500').catch(() => {})
await dialogo().getByRole('button', { name: 'Salvar' }).click(); await page.waitForTimeout(1500)
let total = 0, erros = []
for (const rota of ['#/', '#/viagens', '#/metas', '#/mapa']) {
  await page.goto(base + rota); await page.waitForTimeout(3500)
  const lidos = await page.evaluate(() => [...document.querySelectorAll('[role=text][aria-label]')].map((el) => {
    const mostrado = [...el.children].map((c) => {
      if (!c.dataset.digito) return c.textContent
      const nos = [...c.querySelectorAll('span')].slice(1)
      return nos.sort((a, b) => Number(b.style.opacity) - Number(a.style.opacity))[0]?.textContent ?? '?'
    }).join('')
    return { esperado: el.getAttribute('aria-label'), mostrado }
  }).filter((x) => /\d/.test(x.esperado)))
  total += lidos.length; erros.push(...lidos.filter((x) => x.esperado !== x.mostrado).map((x) => ({ rota, ...x })))
}
console.log(`${total} números lidos; ${erros.length} diferentes`, erros.slice(0, 6))
await browser.close()
process.exit(erros.length || !total ? 1 : 0)
