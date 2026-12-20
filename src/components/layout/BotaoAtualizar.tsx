import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '@/components/IconButton'
import { atualizarTudo } from '@/lib/data/atualizar'

/** Desktop: refaz o carregamento dos dados (o celular usa o gesto de puxar para atualizar). */
export function BotaoAtualizar() {
  const [girando, setGirando] = useState(false)
  async function atualizar() { setGirando(true); try { await atualizarTudo() } finally { setGirando(false) } }
  return (
    <IconButton label="Atualizar dados" className="max-md:hidden" disabled={girando} aria-busy={girando} onClick={() => void atualizar()}>
      <RefreshCw className={girando ? 'animate-spin' : ''} aria-hidden />
    </IconButton>
  )
}
