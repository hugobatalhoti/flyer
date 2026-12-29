import { CAIXA, MARCA } from './marca'

export function Logo() {
  return (
    <span className="inline-flex items-center gap-3 text-xl font-semibold tracking-tight">
      <svg viewBox={CAIXA.join(' ')} className="size-6" fill="currentColor" aria-hidden>
        <path d={MARCA} />
      </svg>
      <span className="group-data-[collapsible=icon]:hidden">Flyer</span>
    </span>
  )
}
