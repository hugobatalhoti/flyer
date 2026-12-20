import { useEffect } from 'react'

/**
 * Mantém duas variáveis CSS com a área realmente visível (acima do teclado):
 *  --vvh: altura visível (visualViewport.height)
 *  --kb:  distância entre a base da área visível e a base da tela (altura do teclado)
 * Os modais do celular usam as duas para nunca ficarem atrás do teclado.
 */
export function instalarVisualViewport() {
  const vv = window.visualViewport
  const raiz = document.documentElement
  const atualizar = () => {
    const altura = vv ? vv.height : window.innerHeight
    const teclado = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0
    raiz.style.setProperty('--vvh', `${Math.round(altura)}px`)
    raiz.style.setProperty('--kb', `${Math.round(teclado)}px`)
    raiz.style.setProperty('--vvt', `${Math.round(vv ? vv.offsetTop : 0)}px`)
  }
  atualizar()
  vv?.addEventListener('resize', atualizar)
  vv?.addEventListener('scroll', atualizar)
  window.addEventListener('resize', atualizar)
  window.addEventListener('orientationchange', atualizar)
}

let travas = 0
/** Trava a rolagem da página enquanto um modal estiver aberto (contador, para modais empilhados). */
export function useTravarRolagem(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return
    travas++
    document.documentElement.classList.add('modal-aberto')
    return () => {
      travas--
      if (travas <= 0) { travas = 0; document.documentElement.classList.remove('modal-aberto') }
    }
  }, [ativo])
}

/** Bloqueia o zoom por pinça (o iOS ignora user-scalable=no). O visualizador de fotos marca a sua área com data-zoom-foto. */
export function bloquearZoom() {
  const bloqueia = (e: Event) => { if (!(e.target as HTMLElement | null)?.closest?.('[data-zoom-foto]')) e.preventDefault() }
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, bloqueia, { passive: false })
  // pinça com dois dedos em navegadores que não têm eventos de gesto
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && !(e.target as HTMLElement | null)?.closest?.('[data-zoom-foto]')) e.preventDefault() }, { passive: false })
}

/** Leva o campo focado para a área visível (depois que o teclado terminou de abrir). */
export function levarCampoParaVisivel(e: { target: EventTarget }) {
  const el = e.target as HTMLElement
  if (!el.matches?.('input, textarea, select, [contenteditable="true"]')) return
  window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300)
}
