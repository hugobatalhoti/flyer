import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/** Estado do diálogo "novo": abre pelo botão ou por /tela?novo=1 (ações rápidas da pesquisa). */
export function useNovoPorUrl() {
  const [params, setParams] = useSearchParams()
  const [local, setLocal] = useState(false)
  const aberto = local || params.get('novo') === '1'
  const mudar = (a: boolean) => { setLocal(a); if (!a && params.get('novo')) setParams((p) => { p.delete('novo'); return p }, { replace: true }) }
  return [aberto, mudar] as const
}
