import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ExpenseFormDialog } from './ExpenseForm'

/** O único botão de registrar gasto: no cabeçalho da tela no desktop e flutuante no celular. */
export function RegistrarGasto({ tripId }: { tripId?: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Button onClick={() => setAberto(true)} className="max-md:fixed max-md:right-4 max-md:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] max-md:z-40 max-md:h-14 max-md:rounded-full max-md:px-5 max-md:shadow-lg">
        <Plus aria-hidden />Registrar gasto
      </Button>
      <ExpenseFormDialog aberto={aberto} aoMudar={setAberto} tripId={tripId} />
    </>
  )
}
