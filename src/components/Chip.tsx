import { Check } from 'lucide-react'
import { Toggle } from '@/components/ui/toggle'

/** Badge clicável (Toggle): clicar seleciona, clicar de novo desmarca. Mostra check quando marcado. */
export function Chip({ marcado, aoMudar, children, className }: { marcado: boolean; aoMudar: (v: boolean) => void; children: React.ReactNode; className?: string }) {
  return (
    <Toggle pressed={marcado} onPressedChange={aoMudar} variant="outline" size="sm"
      className={className}>
      {marcado && <Check aria-hidden />}{children}
    </Toggle>
  )
}
