import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const destinos: Record<string, string> = { i: '/', v: '/viagens', m: '/metas', d: '/destinos', p: '/mapa', r: '/recordacoes', c: '/config' }

/** Atalhos de navegação em dois toques, como "g" e depois "v" (inspirado no painel de gestão). Não valem ao digitar num campo nem com janela aberta. */
export function useAtalhosDeNavegacao() {
  const navegar = useNavigate()
  useEffect(() => {
    let espera = 0
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const alvo = e.target as HTMLElement
      if (alvo.closest?.('input, textarea, select, [contenteditable="true"], [role=dialog], [role=alertdialog], [role=menu]') || document.querySelector('[role=dialog], [role=alertdialog]')) return
      const k = e.key.toLowerCase()
      if (!espera && k === 'g') { espera = window.setTimeout(() => (espera = 0), 1200); return }
      if (espera) { clearTimeout(espera); espera = 0; const to = destinos[k]; if (to) { e.preventDefault(); navegar(to) } }
    }
    addEventListener('keydown', tecla)
    return () => { removeEventListener('keydown', tecla); clearTimeout(espera) }
  }, [navegar])
}
