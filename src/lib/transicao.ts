import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'

/** Destino que acabou de ser aberto: ao voltar para a lista, a capa dele leva o mesmo nome de transição e "pousa" no card. */
let voltandoPara: string | null = null
export const nomeDaCapa = (id: string) => `capa-${id}`
export const capaVoltando = () => voltandoPara
export const limparCapaVoltando = () => { voltandoPara = null }

type Transicao = { finished: Promise<void> }
type Doc = Document & { startViewTransition?: (fn: () => void | Promise<void>) => Transicao }
const reduzir = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const semSuporte = () => !(document as Doc).startViewTransition || reduzir()

/** Roda uma troca de tela com View Transitions. Durante ela, só o conteúdo (#conteudo) faz o fade com leve deslocamento; o menu e o cabeçalho ficam parados. */
function transicionar(atualizar: () => void | Promise<void>) {
  const html = document.documentElement
  html.dataset.vt = '1'
  const t = (document as Doc).startViewTransition!(atualizar)
  void t.finished.finally(() => { delete html.dataset.vt })
  return t
}

const clicouNormal = (e: MouseEvent<HTMLElement>) => !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)

/**
 * Abre o destino com a foto "viajando" do card (ou da miniatura da lista) até a posição dela na tela de dentro.
 * A mesma proporção (16:9) nas duas telas faz a foto crescer sem cortar nem esticar.
 * Sem suporte do navegador, ou com "reduzir movimento", navega do jeito normal (troca direta).
 */
export function abrirDestinoComTransicao(e: MouseEvent<HTMLElement>, id: string, navegar: (to: string) => void, pagina: () => Promise<unknown>) {
  if (!clicouNormal(e) || semSuporte()) return
  e.preventDefault()
  const capa = e.currentTarget.closest('li, tr')?.querySelector<HTMLElement>('[data-capa]')
  void pagina().catch(() => undefined).then(() => {
    if (capa) { capa.style.viewTransitionName = nomeDaCapa(id); capa.style.setProperty('view-transition-class', 'capa') }
    voltandoPara = id
    const t = transicionar(() => flushSync(() => navegar(`/destinos/${id}`)))
    void t.finished.finally(() => { if (capa) capa.style.viewTransitionName = '' })
  })
}

/** Botão "Destinos" da tela de dentro: a foto faz o caminho inverso até o card. */
export function voltarParaDestinosComTransicao(e: MouseEvent<HTMLElement>, navegar: (to: string) => void) {
  if (!clicouNormal(e) || semSuporte()) return
  e.preventDefault()
  transicionar(() => flushSync(() => navegar('/destinos')))
}

const ehDetalhe = (h: string) => /^#\/destinos\/[^/?]+/.test(h)
const ehLista = (h: string) => /^#\/destinos\/?(\?.*)?$/.test(h)
// Atenção: enquanto a atualização da transição está pendente o navegador congela a renderização, então requestAnimationFrame não roda; usamos setTimeout.
const esperar = (pronto: () => boolean) => new Promise<void>((ok) => {
  const fim = performance.now() + 1500
  const volta = () => (pronto() || performance.now() > fim ? setTimeout(ok, 30) : void setTimeout(volta, 16))
  volta()
})

/**
 * Botão voltar/avançar do navegador entre a lista e um destino também anima: o ouvinte entra ANTES do roteador (fase de captura),
 * pede a transição e só libera a atualização quando a nova tela já está no ar.
 */
export function instalarTransicaoDoNavegador() {
  let anterior = location.hash
  addEventListener('popstate', () => {
    const de = anterior, para = location.hash
    anterior = para
    if (semSuporte() || !((ehDetalhe(de) && ehLista(para)) || (ehLista(de) && ehDetalhe(para)))) return
    transicionar(() => esperar(() => !!document.querySelector('[data-destino-detalhe]') === ehDetalhe(para)))
  }, true)
  // O roteador navega com pushState/replaceState (que não disparam hashchange): acompanhamos os dois para saber de onde se veio.
  for (const m of ['pushState', 'replaceState'] as const) {
    const original = history[m].bind(history)
    history[m] = (...a: Parameters<History['pushState']>) => { original(...a); anterior = location.hash }
  }
  addEventListener('hashchange', () => { anterior = location.hash })
}
