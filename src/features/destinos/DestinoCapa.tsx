import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { nomePais } from '@/components/Flag'
import { urlsDaCapa, type TamanhoDaCapa } from '@/lib/capa'
import type { Destination } from '@/lib/types'
import { cn } from '@/lib/utils'

type Props = {
  /** Sem destino (ou sem capa): bloco cinza neutro com um ícone discreto. Nunca uma imagem aleatória. */
  destino: Pick<Destination, 'place' | 'country_code' | 'cover_url'> | null | undefined
  className?: string
  zoom?: boolean
  nomeTransicao?: string
  prioridade?: boolean
  /** Peso da imagem: miniatura para listas e metas, médio para cards, banner e grande onde cabe. Padrão: card. */
  tamanho?: TamanhoDaCapa
  /** Descrição para leitores de tela; vazio marca a imagem como decorativa. */
  alt?: string
}

/** Foto de capa do destino, a única fonte de imagem do app. Cada tamanho tenta o endereço mais leve e cai para o seguinte se não carregar. */
export function DestinoCapa({ destino, className, zoom = true, nomeTransicao, prioridade, tamanho = 'card', alt }: Props) {
  const cadeia = urlsDaCapa(destino?.cover_url, tamanho)
  // posição na cadeia, por capa: ao trocar a foto do destino a contagem recomeça
  const [falhas, setFalhas] = useState<{ capa: string | null | undefined; n: number }>({ capa: undefined, n: 0 })
  const n = falhas.capa === destino?.cover_url ? falhas.n : 0
  const url = cadeia[n]
  const nome = destino ? `${destino.place}, ${nomePais(destino.country_code)}` : ''
  return (
    <div data-capa style={nomeTransicao ? ({ viewTransitionName: nomeTransicao, viewTransitionClass: 'capa' } as React.CSSProperties) : undefined} className={cn('relative overflow-hidden bg-muted', className)}>
      {url ? (
        <img key={url} src={url} alt={alt ?? `Foto de ${nome}`} loading={prioridade ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer"
          onError={() => setFalhas({ capa: destino?.cover_url, n: n + 1 })}
          className={cn('size-full object-cover', zoom && 'transition-transform duration-300 ease-out group-focus-within/capa:scale-105 group-hover/capa:scale-105 motion-reduce:transition-none motion-reduce:group-hover/capa:scale-100 motion-reduce:group-focus-within/capa:scale-100')} />
      ) : (
        <div role="img" aria-label={nome ? `Sem foto de ${nome}` : 'Sem foto'} className="grid size-full place-items-center bg-muted text-muted-foreground/60">
          <ImageOff className="size-[clamp(1rem,28%,2.25rem)]" aria-hidden />
        </div>
      )}
    </div>
  )
}
