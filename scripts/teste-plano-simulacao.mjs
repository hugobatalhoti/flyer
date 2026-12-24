// Teste no navegador: plano mensal por pessoa, lembretes, simulação, roteiro e cards da viagem.
// Uso: node scripts/teste-plano-simulacao.mjs <url-modo-local> <pasta-capturas>  (computador e celular rodam juntos)
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const [base, saida] = process.argv.slice(2)
mkdirSync(saida, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge' })
let falhas = 0

async function rodar(nome, viewport) {
  const linhas = [`--- ${nome}`]
  const confere = (c, m) => { if (!c) falhas++; linhas.push(`${c ? '✓' : '✗'} ${m}`) }
  const texto = async (l) => (await l.innerText()).replace(/\s+/g, ' ')
  const contexto = await browser.newContext({ viewport, isMobile: nome === 'celular', hasTouch: nome === 'celular' })
  const page = await contexto.newPage()
  page.setDefaultTimeout(15_000)
  const erros = []
  page.on('pageerror', (e) => erros.push(e.message))
  page.on('console', (m) => m.type() === 'error' && erros.push(`${m.text().slice(0, 120)} ${m.location().url}`))
  const foto = async (n) => { await page.waitForTimeout(900); await page.screenshot({ path: `${saida}/${nome}-${n}.png`, fullPage: true }) }
  const linhasDoBanco = () => page.evaluate(() => new Promise((ok) => {
    const r = indexedDB.open('flyer')
    r.onsuccess = () => { const q = r.result.transaction('rows').objectStore('rows').getAll(); q.onsuccess = () => ok(q.result) }
  }))
  const semRolagem = async (onde) => confere(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `sem rolagem horizontal: ${onde}`)
  try {
    // 1) cada um confirma a própria parte
    await page.goto(`${base}?demo&hoje=2027-01-02#/viagens`)
    await page.getByText('Florianópolis').first().click()
    const plano = page.getByTestId('plano-do-mes').first(), hugo = plano.getByTestId('parte-hugo'), cecilia = plano.getByTestId('parte-cecilia')
    await plano.waitFor()
    confere(!/Faltam|agora/.test(await texto(plano)), 'sem repetir quanto falta')
    confere(/600,00/.test(await texto(hugo)) && /600,00/.test(await texto(cecilia)), '600 para cada um')
    confere((await hugo.getByRole('button').count()) === 2 && (await cecilia.getByRole('button').count()) === 0, 'Hugo só responde pela parte dele')
    await foto('1-meta-aberta')
    await hugo.getByRole('button', { name: 'Não guardei' }).click()
    confere(/1\.200,00 em fevereiro/.test(await texto(hugo)) && /600,00/.test(await texto(cecilia)), 'não guardei: 1.200 em fevereiro, só para o Hugo')
    await hugo.getByRole('button', { name: 'Mudar' }).click()
    await hugo.getByRole('button', { name: 'Guardei', exact: true }).click()
    confere(/Guardado/.test(await texto(hugo)), 'Hugo guardou')
    await page.waitForTimeout(500) // grava no aparelho
    const id = page.url().split('/viagens/')[1]
    await page.goto(`${base}?hoje=2027-01-05&como=cecilia#/viagens/${id}`)
    await cecilia.getByRole('button', { name: 'Guardei', exact: true }).click()
    confere(/Guardado/.test(await texto(cecilia)), 'Cecília guardou na conta dela')
    await foto('2-os-dois-guardaram')
    const aportes = (await linhasDoBanco()).filter((x) => x.table === 'goal_contributions').map((x) => `${x.row.person}:${x.row.amount}`).sort()
    confere(aportes.join() === 'cecilia:600,hugo:600', `um valor de cada um na barra (${aportes})`)

    // 2) lembrete do dia 15
    await page.goto(`${base}?hoje=2027-02-15#/`)
    await page.getByTestId('plano-do-mes').first().waitFor()
    await page.waitForTimeout(2500)
    confere((await linhasDoBanco()).filter((x) => x.table === 'notifications' && x.row.milestone_key?.includes(':2027-02:meio')).length === 2, 'dia 15: um aviso para cada um')
    await foto('3-visao-geral'); await semRolagem('visão geral')

    // 3) simulação de Santiago
    const santiago = (await linhasDoBanco()).find((x) => x.table === 'destinations' && x.row.place === 'Santiago').id
    await page.goto(`${base}?hoje=2027-01-02#/destinos/${santiago}`)
    const opcoes = page.getByTestId('opcao-simulacao')
    await opcoes.first().waitFor()
    const cartoes = (await opcoes.allInnerTexts()).join(' ')
    confere((await opcoes.count()) === 3 && /Recomendada/.test(await texto(opcoes.first())) && ['De ônibus', 'De avião'].every((m) => cartoes.includes(m)) && !cartoes.includes('De carro'), 'três opções, sem carro (34 h por trecho)')
    await foto('4-simulacao'); await semRolagem('simulação')
    await opcoes.filter({ hasText: 'De avião' }).first().getByRole('button', { name: 'Ver roteiro e links' }).click()
    const detalhe = page.getByTestId('detalhe-simulacao')
    await detalhe.waitFor()
    confere((await page.getByTestId('roteiro-simulado').locator('li button').count()) === 4 && /^Dia 1, /.test(await texto(page.getByTestId('roteiro-simulado'))), 'quatro dias, com o dia em destaque')
    await page.getByTestId('roteiro-simulado').locator('button').nth(1).click()
    if (nome === 'celular') await page.getByTestId('opcoes-detalhe').getByRole('button', { name: /^(Transporte|Hospedagem)/ }).evaluateAll((l) => l.forEach((b) => b.click()))
    const urls = await detalhe.locator('a[target=_blank]').evaluateAll((l) => l.map((a) => a.href))
    confere(['google.com/travel/flights', 'kayak.com.br', 'booking.com', 'airbnb.com.br', 'google.com/maps'].every((s) => urls.some((u) => u.includes(s))), 'links de voo, hotel, Airbnb e mapa')
    confere(/Valle Nevado/.test(await texto(page.getByTestId('roteiro-simulado'))), 'roteiro com o dia de neve em julho')
    await foto('5-detalhe'); await semRolagem('detalhe')
    await page.locator('#sim-diaria').fill('400')
    await page.getByRole('button', { name: 'Avisar quando baixar' }).click()
    const total = (await texto(detalhe)).match(/Média da viagem R\$ ([\d.]+)/)?.[1]
    await page.getByRole('button', { name: 'Criar viagem com esta opção' }).click()
    await page.waitForURL(/#\/viagens\//)
    await page.getByTestId('plano-do-mes').first().waitFor()
    confere(/3 noites/.test(await texto(page.getByTestId('fatos-viagem').first())) && /Avião/.test(await texto(page.getByTestId('fatos-viagem').first())), 'viagem criada com noites e transporte à vista')
    await page.waitForTimeout(700) // grava no aparelho
    const gravada = (await linhasDoBanco()).find((x) => x.table === 'goals' && x.row.trip_id === page.url().split('/viagens/')[1])?.row.target_amount
    confere(!!total && gravada === Number(total.replace('.', '')), `a meta usa o mesmo total da simulação (${total}, gravado ${gravada})`)
    await foto('6-viagem-criada'); await semRolagem('viagem')
    await page.getByRole('tab', { name: 'Roteiro' }).click()
    await page.getByText('Dia a dia').waitFor()
    await page.getByRole('button', { name: 'Expandir todos' }).click()
    await page.getByText('Palácio de La Moneda').first().waitFor()
    await page.getByRole('button', { name: /^Remover Dia de neve/ }).click()
    await page.getByRole('alertdialog').getByRole('button').last().click()
    await page.getByText(/A meta da viagem diminuiu R\$\s800,00/).waitFor()
    confere(true, 'tirar o dia de neve diminui a meta em 800')
    await page.getByRole('button', { name: 'Recolher todos' }).click()
    await page.waitForTimeout(500)
    confere((await page.getByText('Palácio de La Moneda').count()) === 0, 'dias recolhidos')
    confere(true, 'roteiro pronto dentro da viagem')
    await foto('7-roteiro')
    await page.goto(`${base}?hoje=2027-01-02#/viagens`)
    await page.getByTestId('fatos-viagem').first().waitFor()
    await foto('8-lista-viagens'); await semRolagem('lista de viagens')
    await page.goto(`${base}?hoje=2027-01-02#/metas`)
    await page.getByTestId('plano-do-mes').first().waitFor()
    await foto('9-metas'); await semRolagem('metas')
  } catch (e) { confere(false, `parou: ${e.message.split('\n')[0]}`); await foto('erro') }
  confere(erros.length === 0, `sem erros no console ${[...new Set(erros)].slice(0, 4).join(' | ')}`)
  await contexto.close()
  console.log(linhas.join('\n'))
}
await Promise.all([rodar('desktop', { width: 1440, height: 900 }), rodar('celular', { width: 390, height: 844 })])
await browser.close()
process.exit(falhas ? 1 : 0)
