import { useState } from 'react'
import { nomePais } from '@/components/Flag'
import type { Destination } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Foto de capa do destino. Sem foto (ou se ela não carregar): gradiente neutro com a inicial da cidade. */
/** Tamanhos "de degrau" da Wikimedia: se o maior não existir para a imagem, tenta o seguinte. */
const degraus = ['/1280px-', '/960px-', '/500px-']
function proximaResolucao(url: string): string | null {
  const i = degraus.findIndex((d) => url.includes(d))
  return i >= 0 && i < degraus.length - 1 ? url.replace(degraus[i], degraus[i + 1]) : null
}

export function DestinoCapa({ destino, className, zoom = true, nomeTransicao, prioridade }: { destino: Pick<Destination, 'place' | 'country_code' | 'cover_url'>; className?: string; zoom?: boolean; nomeTransicao?: string; prioridade?: boolean }) {
  const [falhou, setFalhou] = useState<string | null>(null)
  const [reduzida, setReduzida] = useState<{ de: string; para: string } | null>(null)
  const url = destino.cover_url && reduzida?.de === destino.cover_url ? reduzida.para : destino.cover_url
  const ok = url && falhou !== url
  return (
    <div data-capa style={nomeTransicao ? ({ viewTransitionName: nomeTransicao, viewTransitionClass: 'capa' } as React.CSSProperties) : undefined} className={cn('relative overflow-hidden bg-muted', className)}>
      {ok ? (
        <img src={url!} alt={`Foto de ${destino.place}, ${nomePais(destino.country_code)}`} loading={prioridade ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => { const p = proximaResolucao(url!); if (p) setReduzida({ de: destino.cover_url!, para: p }); else setFalhou(url) }}
          className={cn('size-full object-cover', zoom && 'transition-transform duration-300 ease-out group-focus-within/capa:scale-105 group-hover/capa:scale-105 motion-reduce:transition-none motion-reduce:group-hover/capa:scale-100 motion-reduce:group-focus-within/capa:scale-100')} />
      ) : (
        <div role="img" aria-label={`Sem foto de ${destino.place}`} className="grid size-full place-items-center bg-gradient-to-br from-muted via-secondary to-accent">
          <span aria-hidden className="text-5xl font-semibold text-muted-foreground/70 select-none">{destino.place.trim().charAt(0).toUpperCase()}</span>
        </div>
      )}
    </div>
  )
}
