import { Bell, BellRing, BookOpen, Check, CheckCheck, ChevronRight, MailOpen, Plane, Receipt, Settings, Sparkles, Target, Luggage, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { IconButton } from '@/components/IconButton'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { TelaCheia } from '@/components/TelaCheia'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDesktop } from '@/hooks/use-media-query'
import { useAuth } from '@/lib/auth'
import { acaoDoAviso } from '@/lib/avisos'
import { notifications, useStatus } from '@/lib/data/store'
import { agruparPorDia, tempoRelativo } from '@/lib/notificacoes'
import type { Notification, NotificationKind } from '@/lib/types'
import { cn } from '@/lib/utils'
import { AvisosPush } from './AvisosPush'

/** Ícone por tipo de aviso. Quando foi o parceiro que fez algo, a foto dele vem na frente e o ícone vira um selo. */
const tipos: Record<NotificationKind, LucideIcon> = { gasto: Receipt, meta: Target, viagem: Luggage, recordacao: BookOpen, lembrete: BellRing, sistema: Sparkles, passagem: Plane }

function Simbolo({ n }: { n: Notification }) {
  const Icone = tipos[n.kind] ?? Sparkles
  if (!n.from_person) return <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><Icone className="size-5" aria-hidden /></span>
  return (
    <span className="relative size-10 shrink-0">
      <PessoaAvatar person={n.from_person} className="size-10 text-xs" />
      <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border bg-background"><Icone className="size-3" aria-hidden /></span>
    </span>
  )
}

/** Título em uma linha, o que mudou logo abaixo e, no fim, quando foi e o que o toque abre. */
function Conteudo({ n }: { n: Notification }) {
  const acao = acaoDoAviso(n.link)
  return (
    <span className="min-w-0 flex-1 text-sm">
      <span className="flex items-center gap-2">
        <span className={cn('min-w-0 truncate', n.read_at ? 'font-medium' : 'font-semibold')} title={n.title}>{n.title}</span>
        {!n.read_at && <><span aria-hidden className="size-2 shrink-0 rounded-full bg-foreground" /><span className="sr-only"> (não lida)</span></>}
      </span>
      {n.message && <span className="mt-0.5 block leading-5 text-pretty text-muted-foreground">{n.message}</span>}
      <span className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
        {tempoRelativo(n.created_at)}
        {acao && <span className="inline-flex items-center font-medium text-foreground">{acao}<ChevronRight className="size-3.5" aria-hidden /></span>}
      </span>
    </span>
  )
}

function useAvisos() {
  const { pessoa, modoLocal } = useAuth()
  const todas = notifications.useRows()
  const navegar = useNavigate()
  // No modo local não há um segundo login, então mostramos também o que foi enviado ao parceiro.
  const minhas = useMemo(() => todas.filter((n) => modoLocal || n.to_person === pessoa), [todas, modoLocal, pessoa])
  const naoLidas = minhas.filter((n) => !n.read_at)
  const lida = (n: Notification, v = true) => notifications.update(n.id, { read_at: v ? new Date().toISOString() : null })
  // Aviso novo do parceiro (tempo real): aparece também como toast do Sonner, com atalho para abrir
  const { carregado } = useStatus()
  const vistas = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (!carregado) return
    if (!vistas.current) { vistas.current = new Set(todas.map((n) => n.id)); return }
    for (const n of todas) {
      if (vistas.current.has(n.id)) continue
      vistas.current.add(n.id)
      if (!modoLocal && n.to_person === pessoa && !n.read_at) toast.info(n.title, { description: n.message || undefined, action: n.link ? { label: acaoDoAviso(n.link)!, onClick: () => { lida(n); navegar(n.link!) } } : undefined })
    }
  }, [todas, carregado]) // eslint-disable-line react-hooks/exhaustive-deps
  return { minhas, naoLidas, lida, marcarTodas: () => naoLidas.forEach((n) => lida(n)), navegar }
}
type Avisos = ReturnType<typeof useAvisos>

const Contador = ({ n }: { n: number }) => n > 0 ? <span aria-hidden className="pointer-events-none absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-foreground px-1 text-[10px] leading-4 font-semibold text-background tabular-nums">{n > 9 ? '9+' : n}</span> : null
const rotuloSino = (n: number) => (n ? `Notificações (${n} não lidas)` : 'Notificações')

/** Sino: no desktop, painel flutuante; no celular, tela cheia com cartões. */
export function Notificacoes() {
  const desktop = useDesktop()
  const avisos = useAvisos()
  return desktop ? <PainelDesktop {...avisos} /> : <TelaDoCelular {...avisos} />
}

/* ---------------- celular: tela cheia, "Hoje" e "Anteriores" ---------------- */
function TelaDoCelular({ minhas, naoLidas, lida, marcarTodas, navegar }: Avisos) {
  const [aberto, setAberto] = useState(false)
  const grupos = useMemo(() => {
    const g = agruparPorDia(minhas.slice(0, 80))
    const hoje = g.find((x) => x.rotulo === 'Hoje')?.itens ?? []
    const antes = g.filter((x) => x.rotulo !== 'Hoje').flatMap((x) => x.itens)
    return [{ rotulo: 'Hoje', itens: hoje }, { rotulo: 'Anteriores', itens: antes }].filter((x) => x.itens.length)
  }, [minhas])
  function abrir(n: Notification) {
    if (!n.read_at) lida(n)
    if (n.link) { setAberto(false); navegar(n.link) }
  }
  return (
    <>
      <span className="relative inline-flex">
        <IconButton label={rotuloSino(naoLidas.length)} className="size-11" onClick={() => setAberto(true)}><Bell className="size-5" aria-hidden /></IconButton>
        <Contador n={naoLidas.length} />
      </span>
      <TelaCheia aberto={aberto} aoFechar={() => setAberto(false)} titulo="Notificações"
        acoes={<>
          <IconButton label="Marcar todas como lidas" className="size-11" disabled={naoLidas.length === 0} onClick={marcarTodas}><CheckCheck className="size-5" aria-hidden /></IconButton>
          <IconButton label="Ajustar avisos" className="size-11" onClick={() => { setAberto(false); navegar('/config/notificacoes') }}><Settings className="size-5" aria-hidden /></IconButton>
        </>}>
        <div className="grid gap-5 p-4">
          <AvisosPush />
          {grupos.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">Nenhuma notificação ainda.</p>
          ) : grupos.map((g) => (
            <section key={g.rotulo} aria-label={g.rotulo} className="grid gap-2">
              <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.rotulo}</h3>
              <ul className="grid gap-2">
                {g.itens.map((n) => (
                  <li key={n.id} className={cn('flex items-start rounded-2xl border bg-card', !n.read_at && 'border-foreground/20')}>
                    <button type="button" onClick={() => abrir(n)} className="flex min-w-0 flex-1 items-start gap-3 rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"><Simbolo n={n} /><Conteudo n={n} /></button>
                    {!n.read_at && <IconButton label="Marcar como lida" className="mt-1.5 mr-1.5 -ml-3 size-11 shrink-0 text-muted-foreground" onClick={() => lida(n)}><Check aria-hidden /></IconButton>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </TelaCheia>
    </>
  )
}

/* ---------------- desktop: painel flutuante ---------------- */
function PainelDesktop({ minhas, naoLidas, lida, marcarTodas, navegar }: Avisos) {
  const [aberto, setAberto] = useState(false)
  const [aba, setAba] = useState<'todas' | 'nao'>('todas')
  const visiveis = aba === 'nao' ? naoLidas : minhas
  const grupos = useMemo(() => agruparPorDia(visiveis.slice(0, 60)), [visiveis])
  function abrir(n: Notification) {
    if (!n.read_at) lida(n)
    if (n.link) { setAberto(false); navegar(n.link) }
  }
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <span className="relative inline-flex">
        <PopoverTrigger asChild>
          <IconButton label={rotuloSino(naoLidas.length)}><Bell aria-hidden /></IconButton>
        </PopoverTrigger>
        <Contador n={naoLidas.length} />
      </span>
      <PopoverContent align="end" sideOffset={8} className="w-[min(26rem,calc(100vw-1rem))] p-0">
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
          <h2 className="text-sm font-semibold">Notificações</h2>
          <IconButton label="Ajustar avisos" size="icon-sm" onClick={() => { setAberto(false); navegar('/config/notificacoes') }}><Settings aria-hidden /></IconButton>
        </div>
        <div className="border-b px-4 pb-3">
          <Tabs value={aba} onValueChange={(v) => setAba(v as typeof aba)}>
            <TabsList className="w-full"><TabsTrigger value="todas">Todas</TabsTrigger><TabsTrigger value="nao">Não lidas{naoLidas.length > 0 && ` (${naoLidas.length})`}</TabsTrigger></TabsList>
          </Tabs>
        </div>
        {grupos.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">{aba === 'nao' ? 'Nada novo por aqui.' : 'Nenhuma notificação ainda.'}</p>
        ) : (
          <div className="max-h-[min(24rem,55dvh)] overflow-y-auto py-1">
            {grupos.map((g) => (
              <section key={g.rotulo} aria-label={g.rotulo}>
                <h3 className="px-4 pt-2 pb-1 text-xs font-semibold text-muted-foreground">{g.rotulo}</h3>
                <ul>
                  {g.itens.map((n) => (
                    <li key={n.id} className="group/aviso relative">
                      <button type="button" onClick={() => abrir(n)} className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 pr-12 text-left outline-none hover:bg-accent focus-visible:bg-accent"><Simbolo n={n} /><Conteudo n={n} /></button>
                      <span className="absolute top-2 right-2 flex gap-0.5 opacity-0 transition-opacity group-focus-within/aviso:opacity-100 group-hover/aviso:opacity-100">
                        {!n.read_at ? <IconButton label="Marcar como lida" size="icon-sm" onClick={() => lida(n)}><Check aria-hidden /></IconButton> : <IconButton label="Marcar como não lida" size="icon-sm" onClick={() => lida(n, false)}><MailOpen aria-hidden /></IconButton>}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        <Separator />
        <div className="flex items-center justify-end gap-2 p-3">
          <Button variant="ghost" size="sm" disabled={naoLidas.length === 0} onClick={marcarTodas}><CheckCheck aria-hidden />Marcar todas como lidas</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
