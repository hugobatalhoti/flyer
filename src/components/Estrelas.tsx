import { Star } from 'lucide-react'
import { fracaoEstrela } from '@/lib/budgets'

/** Cinco estrelas preenchidas proporcionalmente à nota de 0 a 10. */
export function Estrelas({ nota, className = 'size-4' }: { nota: number | null; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={nota == null ? 'Sem nota' : `Nota ${String(nota).replace('.', ',')} de 10`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="relative inline-block" style={{ width: '1em', height: '1em', fontSize: 'inherit' }}>
          <Star aria-hidden className={`${className} absolute inset-0 text-muted-foreground`} />
          <span className="absolute inset-0 overflow-hidden" style={{ width: `${fracaoEstrela(nota, i) * 100}%` }}>
            <Star aria-hidden className={`${className} fill-foreground text-foreground`} />
          </span>
        </span>
      ))}
    </span>
  )
}
