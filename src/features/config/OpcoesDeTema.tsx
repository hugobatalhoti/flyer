import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'

const temas = [['light', 'Claro', Sun], ['dark', 'Escuro', Moon], ['system', 'Sistema', Monitor]] as const

/** Três opções de largura igual, com ícone e nome inteiro. Em telas estreitas viram uma coluna de linhas selecionáveis (nada é cortado). */
export function OpcoesDeTema() {
  const { theme, setTheme } = useTheme()
  const atual = theme ?? 'light'
  return (
    <div role="radiogroup" aria-label="Tema" className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
      {temas.map(([valor, rotulo, Icone]) => {
        const marcado = atual === valor
        return (
          <button key={valor} type="button" role="radio" aria-checked={marcado} onClick={() => setTheme(valor)}
            className={cn('flex min-h-14 items-center gap-3 rounded-xl ring-1 ring-border px-4 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring min-[420px]:flex-col min-[420px]:justify-center min-[420px]:gap-2 min-[420px]:py-3 min-[420px]:text-center',
              marcado ? 'ring-foreground bg-accent' : 'hover:bg-accent/50')}>
            <Icone className="size-5 shrink-0" aria-hidden />
            <span className="flex-1 whitespace-nowrap min-[420px]:flex-none">{rotulo}</span>
            <Check className={cn('size-4 shrink-0 min-[420px]:hidden', marcado ? 'opacity-100' : 'opacity-0')} aria-hidden />
          </button>
        )
      })}
    </div>
  )
}
