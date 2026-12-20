import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/** Seletor de data (Popover + Calendar). O valor é uma string AAAA-MM-DD. */
export function DatePicker({ valor, aoMudar, placeholder = 'Escolha a data', id, desde }: { valor: string; aoMudar: (v: string) => void; placeholder?: string; id?: string; desde?: string }) {
  const [aberto, setAberto] = useState(false)
  const data = valor ? new Date(valor + 'T12:00:00') : undefined
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" className="w-full justify-start font-normal">
          <CalendarIcon className="size-4" aria-hidden />
          {data ? format(data, "dd 'de' MMM 'de' yyyy", { locale: ptBR }) : <span className="text-muted-foreground">{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={ptBR}
          selected={data}
          defaultMonth={data}
          captionLayout="dropdown"
          startMonth={new Date(2000, 0)}
          endMonth={new Date(2040, 11)}
          disabled={desde ? { before: new Date(desde + 'T12:00:00') } : undefined}
          onSelect={(d) => d && (aoMudar(format(d, 'yyyy-MM-dd')), setAberto(false))}
        />
      </PopoverContent>
    </Popover>
  )
}
