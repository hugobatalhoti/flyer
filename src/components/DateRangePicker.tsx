import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'
import type { DateRange } from 'react-day-picker'
import { ptBR } from 'date-fns/locale'
import { Drawer as Vaul } from 'vaul'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useDesktop } from '@/hooks/use-media-query'
import { gravarData, lerData, rotuloPeriodo } from '@/lib/datas'

export type Periodo = { inicio: string; fim: string }

/** "26 mar 2027 - 29 mar 2027 (4 dias, 3 noites)". Mantido com este nome para quem já importava. */
export const resumoDoPeriodo = rotuloPeriodo

/**
 * Regra dos cliques: o 1º grava só o início; o 2º define o fim (se vier antes do início, inverte);
 * um 3º clique começa de novo. Função pura para poder ser testada sem tela.
 */
export function proximaSelecao(atual: Periodo | undefined, dia: string): { inicio: string; fim: string | null } {
  if (atual?.inicio && !atual.fim) return dia >= atual.inicio ? { inicio: atual.inicio, fim: dia } : { inicio: dia, fim: atual.inicio }
  return { inicio: dia, fim: null }
}

type Parcial = { inicio: string; fim: string | null }

/** Seleção de período: toque no primeiro e no último dia. */
export function Intervalo({ valor, aoConfirmar, desktop }: { valor: Periodo; aoConfirmar: (p: Periodo) => void; desktop: boolean }) {
  const [sel, setSel] = useState<Parcial | undefined>(valor.inicio ? { inicio: valor.inicio, fim: valor.fim || valor.inicio } : undefined)
  const intervalo: DateRange | undefined = sel ? { from: lerData(sel.inicio), to: sel.fim ? lerData(sel.fim) : undefined } : undefined
  const resumo = !sel ? 'Escolha o primeiro e o último dia' : sel.fim ? rotuloPeriodo(sel.inicio, sel.fim) : 'Agora escolha o último dia'

  return (
    <div className="grid gap-2">
      <Calendar
        mode="range"
        locale={ptBR}
        selected={intervalo}
        onDayClick={(d, mods) => {
          if (mods.outside && desktop) return
          setSel((atual) => proximaSelecao(atual && { inicio: atual.inicio, fim: atual.fim ?? '' }, gravarData(d)))
        }}
        defaultMonth={intervalo?.from}
        numberOfMonths={desktop ? 2 : 1}
        showOutsideDays={!desktop}
        captionLayout="dropdown"
        startMonth={new Date(2020, 0)}
        endMonth={new Date(2040, 11)}
        className="mx-auto [--cell-size:--spacing(11)] md:[--cell-size:--spacing(9)]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3">
        <p className="min-w-0 text-sm font-medium" aria-live="polite">{resumo}</p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => setSel(undefined)} disabled={!sel}>Limpar</Button>
          <Button type="button" disabled={!sel?.fim} onClick={() => sel?.fim && aoConfirmar({ inicio: sel.inicio, fim: sel.fim })}>Concluir</Button>
        </div>
      </div>
    </div>
  )
}

export function DateRangePicker({ valor, aoMudar, id }: { valor: Periodo; aoMudar: (p: Periodo) => void; id?: string }) {
  const [aberto, setAberto] = useState(false)
  const desktop = useDesktop()
  const texto = rotuloPeriodo(valor.inicio, valor.fim)
  const gatilho = (
    <Button id={id} type="button" variant="outline" className="w-full min-w-0 justify-start font-normal" onClick={desktop ? undefined : () => setAberto(true)}>
      <CalendarIcon className="size-4 shrink-0" aria-hidden />
      {texto ? <span className="truncate" title={texto}>{texto}</span> : <span className="text-muted-foreground">Escolha o período</span>}
    </Button>
  )
  const confirmar = (p: Periodo) => { aoMudar(p); setAberto(false) }

  if (desktop) {
    return (
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>{gatilho}</PopoverTrigger>
        <PopoverContent className="w-auto max-w-[calc(100vw-2rem)] p-0" align="start" collisionPadding={16}>{aberto && <Intervalo valor={valor} aoConfirmar={confirmar} desktop />}</PopoverContent>
      </Popover>
    )
  }
  return (
    <>
      {gatilho}
      <Vaul.NestedRoot open={aberto} onOpenChange={setAberto}>
        <DrawerContent className="max-h-[92dvh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>Período da viagem</DrawerTitle>
            <DrawerDescription>Toque no primeiro e no último dia.</DrawerDescription>
          </DrawerHeader>
          {aberto && <div className="overflow-y-auto"><Intervalo valor={valor} aoConfirmar={confirmar} desktop={false} /></div>}
        </DrawerContent>
      </Vaul.NestedRoot>
    </>
  )
}
