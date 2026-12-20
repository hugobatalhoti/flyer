import { Check, ChevronsUpDown, MapPin } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { lugaresDoPais, nomesDosEstados, type PopularPlace } from '@/data/popularPlaces'
import { cn } from '@/lib/utils'

export type LugarEscolhido = { name: string; state_code: string | null; latitude: number | null; longitude: number | null }

/** Combobox oficial (Popover + Command): lista os lugares famosos do país e sempre aceita texto livre ("Usar “…”"). */
export function LugarCombobox({ pais, valor, aoEscolher, id, desabilitado }: { pais: string; valor: string; aoEscolher: (l: LugarEscolhido) => void; id?: string; desabilitado?: boolean }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const lista = pais ? lugaresDoPais(pais) : []
  const escolher = (l: LugarEscolhido) => { aoEscolher(l); setAberto(false); setTexto('') }
  const digitado = texto.trim()
  const jaExiste = lista.some((p) => p.name.toLowerCase() === digitado.toLowerCase())
  const daLista = (p: PopularPlace) => escolher({ name: p.name, state_code: p.state_code, latitude: p.latitude, longitude: p.longitude })
  return (
    <Popover open={aberto} onOpenChange={(a) => { setAberto(a); if (!a) setTexto('') }}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={aberto} disabled={desabilitado} className="w-full justify-between font-normal">
          <span className="min-w-0 truncate">{valor || <span className="text-muted-foreground">{desabilitado ? 'Escolha o país primeiro' : 'Escolha ou digite o lugar'}</span>}</span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar ou digitar um lugar…" value={texto} onValueChange={setTexto} />
          <CommandList>
            {lista.length > 0 && !digitado && <CommandEmpty>Nada encontrado.</CommandEmpty>}
            <CommandGroup heading={lista.length ? 'Lugares mais procurados' : undefined}>
              {lista.map((p) => (
                <CommandItem key={p.name} value={`${p.name} ${p.state_code ? nomesDosEstados[p.state_code] ?? '' : ''}`} onSelect={() => daLista(p)} className="min-h-11 md:min-h-0">
                  <MapPin aria-hidden className="size-4 text-muted-foreground" />{p.name}{p.state_code && <span className="text-muted-foreground">, {p.state_code}</span>}
                  <Check className={cn('ml-auto size-4', p.name === valor ? 'opacity-100' : 'opacity-0')} aria-hidden />
                </CommandItem>
              ))}
            </CommandGroup>
            {digitado && !jaExiste && (
              <CommandGroup forceMount>
                <CommandItem forceMount value={`usar-${digitado}`} onSelect={() => escolher({ name: digitado, state_code: null, latitude: null, longitude: null })} className="min-h-11 md:min-h-0">
                  Usar “{digitado}”
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
