import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ExpenseFormDialog } from '@/features/gastos/ExpenseForm'

/** Celular: botão circular "+" no header (cor da marca). Dentro de uma viagem, o gasto já nasce nela. */
export function BotaoRegistrarGasto() {
  const [aberto, setAberto] = useState(false)
  const { pathname } = useLocation()
  const tripId = pathname.match(/^\/viagens\/([^/]+)/)?.[1]
  return (
    <>
      <Button size="icon" aria-label="Registrar gasto" className="size-11 shrink-0 rounded-full md:hidden [&_svg]:size-6" onClick={() => setAberto(true)}><Plus aria-hidden /></Button>
      <ExpenseFormDialog aberto={aberto} aoMudar={setAberto} tripId={tripId} />
    </>
  )
}
