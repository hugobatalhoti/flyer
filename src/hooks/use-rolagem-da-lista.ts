import { useEffect, useRef } from 'react'

type Tela = 'destinos' | 'viagens'
const chaves = (tela: Tela) => ({ CHAVE: `flyer:${tela}-rolagem`, VOLTANDO: `flyer:${tela}-voltando` })

/** Chamado pela tela de detalhe: avisa que o próximo retorno à lista deve recuperar a posição de rolagem. */
export const marcarRetornoParaLista = (tela: Tela) => { try { sessionStorage.setItem(chaves(tela).VOLTANDO, '1') } catch { /* sem armazenamento */ } }

type Pos = { janela: number; interna: number }

/**
 * Guarda a posição de rolagem da lista (da janela e do contêiner interno marcado com data-rolagem) e a devolve quando
 * a pessoa volta do detalhe (botão voltar do app, gesto do iOS ou botão do navegador). Só restaura no retorno do detalhe.
 */
export function useRolagemDaLista(tela: Tela, pronto: boolean) {
  const { CHAVE, VOLTANDO } = chaves(tela)
  const raiz = useRef<HTMLDivElement>(null)
  const restaurado = useRef(false)

  useEffect(() => {
    const interno = () => raiz.current?.querySelector<HTMLElement>('[data-rolagem]') ?? null
    const guardar = () => {
      const el = interno()
      const pos: Pos = { janela: window.scrollY, interna: el ? (el.scrollWidth > el.clientWidth + 1 ? el.scrollLeft : el.scrollTop) : 0 }
      try { sessionStorage.setItem(CHAVE, JSON.stringify(pos)) } catch { /* sem armazenamento */ }
    }
    // scroll não "sobe" na árvore: a captura pega o da janela e o dos contêineres
    window.addEventListener('scroll', guardar, { capture: true, passive: true })
    return () => { window.removeEventListener('scroll', guardar, { capture: true }) }
  }, [CHAVE])

  useEffect(() => {
    if (!pronto || restaurado.current) return
    restaurado.current = true
    let voltando = false
    try { voltando = sessionStorage.getItem(VOLTANDO) === '1'; sessionStorage.removeItem(VOLTANDO) } catch { /* sem armazenamento */ }
    if (!voltando) { try { sessionStorage.removeItem(CHAVE) } catch { /* ok */ } return }
    let pos: Pos | null = null
    try { pos = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null') } catch { /* ok */ }
    if (!pos) return
    const alvo = pos
    let tentativas = 0
    const aplicar = () => {
      const el = raiz.current?.querySelector<HTMLElement>('[data-rolagem]') ?? null
      if (el) { if (el.scrollWidth > el.clientWidth + 1) el.scrollLeft = alvo.interna; else el.scrollTop = alvo.interna }
      window.scrollTo(0, alvo.janela)
      if (++tentativas < 6) requestAnimationFrame(aplicar) // imagens e listas ainda podem estar medindo
    }
    aplicar()
  }, [pronto, CHAVE, VOLTANDO])

  return raiz
}
