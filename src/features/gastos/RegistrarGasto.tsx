import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ExpenseFormDialog } from './ExpenseForm'

/** Botão de registrar gasto no cabeçalho da tela (desktop). No celular ele vive no header do app (BotaoRegistrarGasto). */
export function RegistrarGasto({ tripId }: { tripId?: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Button onClick={() => setAberto(true)} className="max-md:hidden">
        <Plus aria-hidden />Registrar gasto
      </Button>
      <ExpenseFormDialog aberto={aberto} aoMudar={setAberto} tripId={tripId} />
    </>
  )
}
