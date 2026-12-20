import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ExpenseFormDialog } from '@/features/gastos/ExpenseForm'

/**
 * Celular: botão "+" no header (círculo de 36 px dentro de uma área de toque de 44 px).
 * iOS só abre o teclado se o foco acontece DENTRO do toque: por isso um campo numérico de apoio, já montado, recebe o foco
 * de forma síncrona no clique; quando o formulário monta, o campo "Valor" assume o foco e o teclado continua aberto.
 */
export function BotaoRegistrarGasto() {
  const [aberto, setAberto] = useState(false)
  const apoio = useRef<HTMLInputElement>(null)
  const { pathname } = useLocation()
  const tripId = pathname.match(/^\/viagens\/([^/]+)/)?.[1]
  return (
    <>
      <input ref={apoio} aria-hidden tabIndex={-1} inputMode="decimal" readOnly={false} className="pointer-events-none fixed top-0 left-0 size-px opacity-0 md:hidden" style={{ fontSize: 16 }} />
      <button type="button" aria-label="Registrar gasto" className="grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
        onClick={() => { apoio.current?.focus({ preventScroll: true }); setAberto(true) }}>
        <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground transition-colors active:bg-primary-hover"><Plus className="size-5" aria-hidden /></span>
      </button>
      <ExpenseFormDialog aberto={aberto} aoMudar={setAberto} tripId={tripId} />
    </>
  )
}
