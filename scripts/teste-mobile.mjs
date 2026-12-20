// Teste no navegador dos ajustes de celular: navegação inferior, header, configurações, teclado nos modais,
// Destinos sem rolagem, Mapa em tela cheia, Recordações (grade + visualizador), em celular e desktop, claro e escuro.
// Uso: node scripts/teste-mobile.mjs <url-modo-local> <pasta-capturas> <dados.json> <pasta-fotos>
// (rode o app SEM as variáveis do Supabase para cair no modo local; os dados vêm de um JSON de backup)
import { chromium } from 'playwright-core'
import { readFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [base, saida, dadosJson, pastaFotos] = process.argv.slice(2)
mkdirSync(saida, { recursive: true })
const dados = JSON.parse(readFileSync(dadosJson, 'utf8'))
const fotos = readdirSync(pastaFotos).filter((n) => n.endsWith('.webp')).sort().map((n) => join(pastaFotos, n))
const browser = await chromium.launch({ channel: 'msedge' })
let falhas = 0
const erro = (m) => { falhas++; console.error('✗', m) }
const ok = (m) => console.log('✓', m)
const confere = (c, m) => (c ? ok(m) : erro(m))

async function semear(page) {
  await page.goto(`${base}#/`); await page.waitForTimeout(1500)
  await page.evaluate(async (dados) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('flyer', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const tx = db.transaction('rows', 'readwrite'); const st = tx.objectStore('rows')
    // troca os destinos de exemplo pelos reais
    await new Promise((res) => { const q = st.index('porTabela').getAllKeys('destinations'); q.onsuccess = () => { for (const k of q.result) st.delete(k); res() } })
    for (const [tabela, linhas] of Object.entries(dados)) { if (tabela === 'notifications') continue; for (const row of linhas) st.put({ table: tabela, id: row.id, row }) }
    await new Promise((res) => { tx.oncomplete = res })
    db.close()
  }, dados)
  await page.reload(); await page.waitForTimeout(2500)
}

const rotas = [['inicio', '#/'], ['viagens', '#/viagens'], ['destinos', '#/destinos'], ['metas', '#/metas'], ['mapa', '#/mapa'], ['recordacoes', '#/recordacoes'], ['config', '#/config']]

for (const [nome, vp, touch] of [['celular', { width: 390, height: 844 }, true], ['desktop', { width: 1440, height: 900 }, false]]) {
  for (const tema of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: vp, locale: 'pt-BR', hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 })
    if (tema === 'dark') await ctx.addInitScript(() => localStorage.setItem('flyer-tema', 'dark'))
    const page = await ctx.newPage()
    const tag = `${nome}-${tema}`
    const erros = []
    page.on('pageerror', (e) => erros.push(String(e)))
    await semear(page)

    if (tema === 'light') confere(await page.evaluate(() => !document.documentElement.classList.contains('dark')), `${tag}: tema padrão é claro`)
    else confere(await page.evaluate(() => document.documentElement.classList.contains('dark')), `${tag}: escolha de tema escuro é respeitada`)

    // ----- header: só busca (celular), notificações e perfil
    const botoesHeader = await page.$$eval('header button, header a', (els) => els.filter((e) => e.getClientRects().length).map((e) => e.getAttribute('aria-label') ?? e.textContent?.trim() ?? ''))
    console.log(`  ${tag} header:`, JSON.stringify(botoesHeader))
    if (nome === 'celular') {
      confere(await page.locator('nav[aria-label="Navegação principal"]').isVisible(), `${tag}: barra inferior visível`)
      const itens = await page.$$eval('nav[aria-label="Navegação principal"] a', (els) => els.map((e) => ({ t: e.textContent.trim(), h: e.getBoundingClientRect().height })))
      confere(itens.length === 4 && itens.every((i) => i.h >= 48), `${tag}: 4 itens com 48 px ou mais (${itens.map((i) => i.t).join(', ')})`)
      confere(itens.map((i) => i.t.replace(/^[A-Z]{2}(?=Perfil)/, '')).join('|') === 'Visão geral|Viagens|Recordações|Perfil', `${tag}: itens da barra na ordem combinada`)
      confere((await page.getByRole('button', { name: 'Abrir o menu' }).count()) === 0, `${tag}: hambúrguer não existe mais`)
      confere(await page.getByRole('button', { name: 'Pesquisar' }).first().isVisible(), `${tag}: lupa de pesquisa no lugar do hambúrguer`)
      // o perfil leva a uma tela, não a um modal
      await page.locator('nav[aria-label="Navegação principal"] a', { hasText: 'Perfil' }).click(); await page.waitForTimeout(700)
      confere(page.url().includes('/config') && (await page.locator('[role="menu"], [role="dialog"]').count()) === 0, `${tag}: Perfil abre uma tela (sem modal)`)
      // seletor interno: Viagens | Destinos, Visão geral | Metas, Livros | Mapa
      for (const [de, aba, vai] of [['#/', 'Metas', '/metas'], ['#/viagens', 'Destinos', '/destinos'], ['#/recordacoes', 'Mapa', '/mapa']]) {
        await page.goto(`${base}${de}`); await page.waitForTimeout(900)
        await page.getByRole('tab', { name: aba }).click(); await page.waitForTimeout(700)
        confere(page.url().includes(vai), `${tag}: seletor leva a ${aba}`)
        const ativo = await page.locator('nav[aria-label="Navegação principal"] a[aria-current="page"]').innerText()
        confere(ativo.trim() !== 'Perfil', `${tag}: ${aba} mantém a seção na barra (${ativo.trim()})`)
      }
    } else {
      confere(!(await page.locator('nav[aria-label="Navegação principal"]').isVisible()), `${tag}: sem barra inferior no desktop`)
      confere(await page.getByRole('button', { name: /recolher o menu/ }).isVisible(), `${tag}: sidebar com gatilho no desktop`)
    }

    // ----- menu do perfil: itens movidos para cá
    if (nome === 'desktop') {
    await page.getByRole('button', { name: /menu do perfil/ }).click(); await page.waitForTimeout(300)
    const menu = await page.locator('[role="menu"]').innerText()
    confere(['Modo discreto', 'Atualizar dados', 'Aparência', 'Configurações'].every((t) => menu.includes(t)), `${tag}: menu do perfil reúne tema, modo discreto e atualizar`)
    await page.screenshot({ path: join(saida, `${tag}-perfil.png`) })
    await page.keyboard.press('Escape')
    }

    // ----- cada tela: sem overflow horizontal
    for (const [r, h] of rotas) {
      await page.goto(`${base}${h}`); await page.waitForTimeout(r === 'mapa' ? 2500 : 1200)
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.scrollingElement.scrollHeight, ih: innerHeight }))
      confere(m.sw <= vp.width && m.iw <= vp.width, `${tag} ${r}: sem rolagem horizontal (${m.sw}/${m.iw}, tela ${vp.width})`)
      if (m.sw > vp.width || m.iw > vp.width) console.log('   culpados:', JSON.stringify(await page.evaluate((w) => [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > w + 1).slice(0, 8).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 70) + ' right=' + Math.round(e.getBoundingClientRect().right)), vp.width)))
      if (nome === 'celular' && r === 'destinos') confere(m.sh <= m.ih + 1, `${tag} destinos: sem rolagem vertical (${m.sh}/${m.ih})`)
      if (nome === 'celular' && r === 'mapa') {
        const caixa = await page.locator('[data-zoom]').boundingBox()
        confere(caixa.width >= vp.width - 1 && caixa.height > vp.height - 64 - 68 - 100, `${tag} mapa: ocupa a tela toda (${Math.round(caixa.width)}x${Math.round(caixa.height)})`)
      }
      if (nome === 'celular') {
        const peq = await page.$$eval('main button:not([role="tab"]), main a[href]', (els) => els.filter((e) => e.getClientRects().length && (e.getBoundingClientRect().height < 40 && e.getBoundingClientRect().width < 40)).map((e) => (e.getAttribute('aria-label') ?? e.textContent?.trim() ?? '').slice(0, 30)))
        if (peq.length) console.log(`  ${tag} ${r}: alvos pequenos (<40px):`, JSON.stringify([...new Set(peq)]))
      }
      await page.screenshot({ path: join(saida, `${tag}-${r}.png`) })
    }

    // ----- configurações: abas em largura total, sem rolagem lateral
    await page.goto(`${base}#/config`); await page.waitForTimeout(800)
    if (nome === 'desktop') {
      const lista = await page.locator('[role="tablist"]').first().evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }))
      confere(lista.sw <= lista.cw + 1, `${tag} config: abas sem rolagem lateral (${lista.sw}/${lista.cw})`)
      await page.getByRole('tab', { name: 'Aparência' }).click(); await page.waitForTimeout(400)
    } else {
      confere(await page.getByRole('heading', { name: 'Perfil' }).first().isVisible(), `${tag} config: título Perfil no celular`)
      confere(await page.getByText('Sair da conta').count() === 0, `${tag} config: modo local sem Sair`)
    }
    // tema: um controle segmentado (3 opções num só grupo), nunca 3 botões soltos
    const grupo = page.getByRole('tablist', { name: 'Tema' })
    confere(await grupo.isVisible() && (await grupo.getByRole('tab').count()) === 3, `${tag} config: tema em controle segmentado com 3 opções`)
    await grupo.getByRole('tab', { name: 'Escuro' }).click(); await page.waitForTimeout(300)
    confere(await page.evaluate(() => document.documentElement.classList.contains('dark')), `${tag} config: Escuro aplica o tema`)
    await grupo.getByRole('tab', { name: 'Claro' }).click(); await page.waitForTimeout(300)
    await page.screenshot({ path: join(saida, `${tag}-config-tema.png`) })
    if (tema === 'dark') await grupo.getByRole('tab', { name: 'Escuro' }).click()
    confere(await page.getByRole('button', { name: 'Salvar alterações' }).count() === 0, `${tag} config: no modo local não há troca de senha (sem login)`)

    // ----- teclado: modal de registrar gasto
    if (nome === 'celular') {
      await page.goto(`${base}#/`); await page.waitForTimeout(1000)
      await page.getByRole('button', { name: 'Registrar gasto' }).click(); await page.waitForTimeout(800)
      await page.evaluate(() => { document.documentElement.style.setProperty('--kb', '320px'); document.documentElement.style.setProperty('--vvh', `${innerHeight - 320}px`) })
      await page.waitForTimeout(400)
      const g = await page.locator('[data-slot="drawer-content"]').boundingBox()
      confere(g.y >= 0 && g.y + g.height <= 844 - 320 + 1, `${tag} teclado: modal inteiro acima do teclado (topo ${Math.round(g.y)}, base ${Math.round(g.y + g.height)} de ${844 - 320})`)
      confere(await page.evaluate(() => document.documentElement.classList.contains('modal-aberto')), `${tag} teclado: rolagem da página travada`)
      const fonte = await page.$$eval('[data-slot="drawer-content"] input:not([type=checkbox]):not([type=radio])', (els) => Math.min(...els.filter((e) => e.getClientRects().length).map((e) => parseFloat(getComputedStyle(e).fontSize))))
      confere(fonte >= 16, `${tag} teclado: campos com fonte mínima de 16px (${fonte}px)`)
      await page.screenshot({ path: join(saida, `${tag}-teclado.png`) })
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      await page.evaluate(() => { document.documentElement.style.removeProperty('--kb'); document.documentElement.style.removeProperty('--vvh') })
    }

    // ----- Recordações: abrir livro sem efeito, grade, visualizador
    await page.goto(`${base}#/recordacoes`); await page.waitForTimeout(1500)
    confere(!(await page.getByText('Abra um livro').count()), `${tag} recordações: sem o texto de instrução`)
    const livro = page.getByRole('button', { name: /Abrir o livro/ }).first()
    await livro.click(); await page.waitForTimeout(150)
    confere(page.url().includes('/recordacoes/'), `${tag} recordações: abre o livro na hora`)
    confere((await page.locator('.livro-capa').count()) === 0, `${tag} recordações: sem animação de capa`)
    await page.waitForTimeout(600)
    confere(await page.getByText('Este livro ainda não tem fotos').isVisible(), `${tag} livro: estado vazio simples`)
    await page.screenshot({ path: join(saida, `${tag}-livro-vazio.png`) })
    // envia as fotos pelo mesmo caminho do app
    await page.locator('input[type=file]').setInputFiles(fotos)
    await page.waitForFunction((n) => document.querySelectorAll('ul img').length >= n, fotos.length, { timeout: 90000 })
    const grade = await page.$$eval('ul img', (els) => els.map((e) => Math.round(e.getBoundingClientRect().left)))
    const colunas = new Set(grade.filter((x) => x > 0)).size
    confere(grade.length === fotos.length, `${tag} livro: ${grade.length} fotos na grade`)
    confere(nome === 'celular' ? colunas === 2 : colunas >= 4, `${tag} livro: ${colunas} colunas`)
    await page.screenshot({ path: join(saida, `${tag}-livro-grade.png`) })
    await page.locator('ul button').first().click(); await page.waitForTimeout(500)
    confere(await page.getByText(`1 / ${fotos.length}`).isVisible(), `${tag} visualizador: abre na foto 1`)
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200)
    confere(await page.getByText(`2 / ${fotos.length}`).isVisible(), `${tag} visualizador: seta troca a foto`)
    if (nome === 'celular') {
      await page.evaluate(() => {
        const alvo = document.querySelector('[role=dialog] img'); const r = alvo.getBoundingClientRect()
        const t = (x, tipo) => alvo.dispatchEvent(new TouchEvent(tipo, { bubbles: true, cancelable: true, touches: tipo === 'touchend' ? [] : [new Touch({ identifier: 1, target: alvo, clientX: x, clientY: r.top + 40 })], changedTouches: [new Touch({ identifier: 1, target: alvo, clientX: x, clientY: r.top + 40 })] }))
        t(300, 'touchstart'); t(100, 'touchend')
      })
      await page.waitForTimeout(250)
      confere(await page.getByText(`3 / ${fotos.length}`).isVisible(), `${tag} visualizador: deslizar troca a foto`)
      confere(!(await page.getByRole('button', { name: 'Próxima foto' }).isVisible()), `${tag} visualizador: setas escondidas no celular`)
    } else confere(await page.getByRole('button', { name: 'Próxima foto' }).isVisible(), `${tag} visualizador: setas visíveis no desktop`)
    await page.screenshot({ path: join(saida, `${tag}-visualizador.png`) })
    await page.getByRole('button', { name: 'Fechar' }).click(); await page.waitForTimeout(300)
    confere(!(await page.getByText(`/ ${fotos.length}`).isVisible().catch(() => false)), `${tag} visualizador: fecha`)

    confere(erros.length === 0, `${tag}: sem erros de JavaScript${erros.length ? ' ' + erros.slice(0, 2).join(' | ') : ''}`)
    await ctx.close()
  }
}
await browser.close()
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo')
process.exit(falhas ? 1 : 0)
