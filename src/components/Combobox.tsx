import { Check, ChevronsUpDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export type OpcaoCombo = { valor: string; rotulo: string; extra?: ReactNode }

/** Combobox oficial do shadcn (Popover + Command) com busca. */
export function Combobox({ valor, aoMudar, opcoes, placeholder, busca = 'Buscar…', vazio = 'Nada encontrado.', id }: { valor: string; aoMudar: (v: string) => void; opcoes: OpcaoCombo[]; placeholder: string; busca?: string; vazio?: string; id?: string }) {
  const [aberto, setAberto] = useState(false)
  const atual = opcoes.find((o) => o.valor === valor)
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={aberto} className="w-full justify-between font-normal">
          <span className="flex min-w-0 items-center gap-2 truncate">{atual ? <>{atual.extra}{atual.rotulo}</> : <span className="text-muted-foreground">{placeholder}</span>}</span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder={busca} />
          <CommandList>
            <CommandEmpty>{vazio}</CommandEmpty>
            <CommandGroup>
              {opcoes.map((o) => (
                <CommandItem key={o.valor} value={o.rotulo} onSelect={() => (aoMudar(o.valor), setAberto(false))} className="min-h-11 md:min-h-0">
                  {o.extra}
                  {o.rotulo}
                  <Check className={cn('ml-auto size-4', o.valor === valor ? 'opacity-100' : 'opacity-0')} aria-hidden />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
