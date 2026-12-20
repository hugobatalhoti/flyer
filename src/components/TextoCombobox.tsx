import { ChevronsUpDown } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/** Combobox oficial (Popover + Command) com opções prontas e texto livre ("Usar “…”"). */
export function TextoCombobox({ valor, aoMudar, opcoes, placeholder, id }: { valor: string; aoMudar: (v: string) => void; opcoes: string[]; placeholder: string; id?: string }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const digitado = texto.trim()
  const escolher = (v: string) => { aoMudar(v); setAberto(false); setTexto('') }
  return (
    <Popover open={aberto} onOpenChange={(a) => { setAberto(a); if (!a) setTexto('') }}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={aberto} className="w-full min-w-0 justify-between font-normal">
          <span className="min-w-0 truncate" title={valor}>{valor || <span className="text-muted-foreground">{placeholder}</span>}</span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar ou digitar…" value={texto} onValueChange={setTexto} />
          <CommandList>
            {!digitado && <CommandEmpty>Nada encontrado.</CommandEmpty>}
            <CommandGroup>
              {opcoes.map((o) => <CommandItem key={o} value={o} onSelect={() => escolher(o)} className="min-h-11 md:min-h-0">{o}</CommandItem>)}
            </CommandGroup>
            {digitado && !opcoes.some((o) => o.toLowerCase() === digitado.toLowerCase()) && (
              <CommandGroup forceMount>
                <CommandItem forceMount value={`usar-${digitado}`} onSelect={() => escolher(digitado)} className="min-h-11 md:min-h-0">Usar “{digitado}”</CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
