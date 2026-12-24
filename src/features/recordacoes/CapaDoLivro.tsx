import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import type { CapaFonte, SpineColor } from '@/lib/types'
import { couro, fontesDeCapa, textoDaCapa } from './cores'

/**
 * Capa de livro: lombada à esquerda (sulco e sombra), bordas de páginas à direita.
 * Sem foto, o título ocupa a capa dentro de uma moldura fina (com a fonte escolhida);
 * com foto, ela vai numa moldura no alto e o título embaixo. Só a cor e o título já bastam para ficar bonita.
 */
export function CapaDoLivro({ titulo, subtitulo, cor, fonte = 'padrao', foto, miniatura, className }: { titulo: string; subtitulo?: string; cor: SpineColor; fonte?: CapaFonte; foto?: string | null; miniatura?: string | null; className?: string }) {
  const tinta = textoDaCapa(cor)
  const f = fontesDeCapa[fonte] ?? fontesDeCapa.padrao
  const tituloEstilo: CSSProperties = { fontFamily: f.familia, fontWeight: 600, fontSize: `calc(var(--tam-titulo, 1.35rem) * ${f.escala})` }
  return (
    <span className={cn('relative block aspect-[3/4] overflow-hidden rounded-l-[4px] rounded-r-[12px] shadow-[0_1px_2px_rgba(0,0,0,.25),0_14px_22px_-12px_rgba(0,0,0,.55)] ring-1 ring-black/10', className)} style={{ background: couro(cor), color: tinta, containerType: 'inline-size' } as CSSProperties}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-[9%] bg-gradient-to-r from-black/35 via-black/15 to-transparent" />
      <span aria-hidden className="absolute inset-y-0 left-[9%] w-px bg-white/30" />
      <span aria-hidden className="absolute inset-y-0 left-[10%] w-px bg-black/20" />
      <span aria-hidden className="absolute inset-y-[2%] right-0 w-[3%] bg-[repeating-linear-gradient(to_bottom,rgba(255,255,255,.55)_0_1px,rgba(0,0,0,.12)_1px_3px)] opacity-60" />
      {foto ? (
        <>
          <span className="absolute inset-x-[15%] top-[8%] bottom-[38%] overflow-hidden rounded-xs bg-black/10 shadow-[0_0_0_1px_rgba(0,0,0,.18),0_0_0_4px_rgba(255,255,255,.22)]">
            <img src={miniatura ?? foto} alt="" loading="lazy" decoding="async" className="size-full object-cover" onError={(e) => { if (e.currentTarget.src !== foto) e.currentTarget.src = foto }} />
          </span>
          <span className="absolute inset-x-[15%] bottom-[7%] block">
            <span className="block leading-[round(up,1.2em,4px)] tracking-wide [text-wrap:balance]" style={{ ...tituloEstilo, ['--tam-titulo' as string]: 'round(clamp(0.85rem, 8.5cqw, 1.2rem), 4px)' }}>{titulo}</span>
          </span>
        </>
      ) : (
        <span className="absolute inset-[6%_6%_6%_15%] flex flex-col items-center justify-center rounded-xs border border-current/35 p-[6%] text-center">
          <span className="block leading-[round(up,1.2em,4px)] tracking-wide [text-wrap:balance]" style={{ ...tituloEstilo, ['--tam-titulo' as string]: 'round(clamp(1.05rem, 11cqw, 1.7rem), 4px)' }}>{titulo}</span>
          <span aria-hidden className="my-[6%] block h-px w-[28%] bg-current opacity-40" />
          {subtitulo && <span className="block text-[length:round(up,clamp(0.65rem,5.2cqw,0.85rem),4px)] leading-[round(up,1.2em,4px)] opacity-80 [text-wrap:balance]">{subtitulo}</span>}
        </span>
      )}
    </span>
  )
}
