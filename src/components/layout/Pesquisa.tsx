import { BookOpen, Compass, DatabaseBackup, Download, Eye, EyeOff, Luggage, Moon, Receipt, Search, Sun, Target } from 'lucide-react'
import { useTheme } from 'next-themes'
import { ExpenseFormDialog } from '@/features/gastos/ExpenseForm'
import { exportarPlanilha } from '@/lib/data/exportarDados'
import { baixarBackup } from '@/lib/data/backup'
import { useDiscreto } from '@/lib/privacidade'
import { cn } from '@/lib/utils'
import { useAlternarDiscreto } from './BotaoDiscreto'
import { nav } from './nav'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { IconButton } from '@/components/IconButton'
import { TelaCheia } from '@/components/TelaCheia'
import { useDesktop } from '@/hooks/use-media-query'
import { destinations, expenses, goals, memories, trips } from '@/lib/data/store'
import { rotuloLugar } from '@/lib/destinos'
import { formatarData, formatarMoeda } from '@/lib/finance'
import { labels } from '@/lib/types'

const abrirPesquisa = () => dispatchEvent(new Event('flyer:pesquisar'))

/** Campo de pesquisa centralizado no header (some no celular, onde vira só o ícone). */
export function CampoPesquisa() {
  return (
    <Button type="button" variant="outline" onClick={abrirPesquisa} size="sm" className="hidden h-9 w-full max-w-[24rem] justify-start gap-2 font-normal text-muted-foreground md:flex" aria-label="Pesquisar (Ctrl K)">
      <Search aria-hidden />Pesquisar…<kbd className="ml-auto rounded border px-1.5 text-xs">Ctrl K</kbd>
    </Button>
  )
}
export function IconePesquisa({ className }: { className?: string }) {
  return <IconButton label="Pesquisar" className={cn('size-11 md:hidden [&_svg]:size-6', className)} onClick={abrirPesquisa}><Search className="size-6" aria-hidden /></IconButton>
}

/** Janela da pesquisa global (Ctrl/Cmd + K): destinos, viagens, metas e gastos. */
export function Pesquisa() {
  const [aberto, setAberto] = useState(false)
  const navegar = useNavigate()
  const dests = destinations.useRows()
  const viagens = trips.useRows()
  const metas = goals.useRows()
  const gastos = expenses.useRows()
  const livros = memories.useRows()

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setAberto((a) => !a) }
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])

  useEffect(() => {
    const abrir = () => setAberto(true)
    addEventListener('flyer:pesquisar', abrir)
    return () => removeEventListener('flyer:pesquisar', abrir)
  }, [])

  const ir = (to: string) => { setAberto(false); navegar(to) }
  const desktop = useDesktop()
  const [gasto, setGasto] = useState(false)
  const { theme, setTheme } = useTheme()
  const discreto = useDiscreto()
  const alternarDiscreto = useAlternarDiscreto()
  const acoes = [
    { rotulo: 'Registrar gasto', icone: Receipt, fazer: () => setGasto(true) },
    { rotulo: 'Planejar uma viagem', icone: Luggage, fazer: () => navegar('/viagens?novo=1') },
    { rotulo: 'Nova meta', icone: Target, fazer: () => navegar('/metas?novo=1') },
    { rotulo: 'Novo destino', icone: Compass, fazer: () => navegar('/destinos?novo=1') },
    { rotulo: theme === 'dark' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro', icone: theme === 'dark' ? Sun : Moon, fazer: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
    { rotulo: discreto ? 'Mostrar valores' : 'Esconder valores (modo discreto)', icone: discreto ? Eye : EyeOff, fazer: () => alternarDiscreto(!discreto) },
    { rotulo: 'Exportar planilha', icone: Download, fazer: () => void exportarPlanilha() },
    { rotulo: 'Baixar backup (.json)', icone: DatabaseBackup, fazer: () => void baixarBackup() },
  ]
  const grupos = (
    <>
      <CommandEmpty>Nada encontrado.</CommandEmpty>
      <CommandGroup heading="Ações rápidas">
        {acoes.map((a) => <CommandItem key={a.rotulo} value={`ação ${a.rotulo}`} onSelect={() => { setAberto(false); a.fazer() }}><a.icone aria-hidden />{a.rotulo}</CommandItem>)}
      </CommandGroup>
      <CommandGroup heading="Telas">
        {nav.map((n) => <CommandItem key={n.to} value={`tela ${n.label}`} onSelect={() => ir(n.to)}><n.icon aria-hidden />{n.label}</CommandItem>)}
      </CommandGroup>
      <CommandGroup heading="Destinos">
        {dests.map((d) => <CommandItem key={d.id} value={`destino ${d.place}`} onSelect={() => ir(`/destinos/${d.id}`)}><Compass aria-hidden />{rotuloLugar(d)}<span className="ml-auto text-xs text-muted-foreground">{labels.destinationStatus[d.status]}</span></CommandItem>)}
      </CommandGroup>
      <CommandGroup heading="Viagens">
        {viagens.map((t) => <CommandItem key={t.id} value={`viagem ${t.name} ${t.place}`} onSelect={() => ir(`/viagens/${t.id}`)}><Luggage aria-hidden />{t.name}<span className="ml-auto text-xs text-muted-foreground">{formatarData(t.start_date)}</span></CommandItem>)}
      </CommandGroup>
      <CommandGroup heading="Recordações">
        {livros.map((m) => <CommandItem key={m.id} value={`livro recordação ${m.title} ${m.subtitle}`} onSelect={() => ir(`/recordacoes/${m.id}`)}><BookOpen aria-hidden />{m.title}</CommandItem>)}
      </CommandGroup>
      <CommandGroup heading="Metas">
        {metas.map((m) => <CommandItem key={m.id} value={`meta ${m.title}`} onSelect={() => ir(m.trip_id ? `/viagens/${m.trip_id}` : '/metas')}><Target aria-hidden />{m.title}</CommandItem>)}
      </CommandGroup>
      <CommandGroup heading="Gastos">
        {gastos.map((g) => <CommandItem key={g.id} value={`gasto ${g.description} ${labels.category[g.category]} ${g.amount}`} onSelect={() => ir(`/viagens/${g.trip_id}`)}><Receipt aria-hidden />{g.description || labels.category[g.category]}<span className="ml-auto text-xs text-muted-foreground">{formatarMoeda(g.amount, g.currency)}</span></CommandItem>)}
      </CommandGroup>
    </>
  )
  return (
    <>
      {desktop ? (
        <CommandDialog open={aberto} onOpenChange={setAberto} title="Pesquisar" description="Destinos, viagens, metas e gastos">
          <CommandInput placeholder="Pesquisar destinos, viagens, metas e gastos…" />
          <CommandList>{grupos}</CommandList>
        </CommandDialog>
      ) : (
        <Command className="hidden">
          <TelaCheia aberto={aberto} aoFechar={() => setAberto(false)} titulo="Pesquisar"
            cabecalho={<div className="min-w-0 flex-1 [&_[data-slot=command-input-wrapper]]:h-12 [&_[data-slot=command-input-wrapper]]:border-0"><CommandInput autoFocus placeholder="Pesquisar no Flyer" /></div>}>
            <CommandList className="max-h-none overscroll-contain">{grupos}</CommandList>
          </TelaCheia>
        </Command>
      )}
      <ExpenseFormDialog aberto={gasto} aoMudar={setGasto} />
    </>
  )
}
