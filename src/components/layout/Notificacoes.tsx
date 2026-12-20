import { Bell, BellRing, BookOpen, Check, CheckCheck, MailOpen, Receipt, Settings, Sparkles, Target, Luggage, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { IconButton } from '@/components/IconButton'
import { TelaCheia } from '@/components/TelaCheia'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDesktop } from '@/hooks/use-media-query'
import { useAuth } from '@/lib/auth'
import { notifications, useStatus } from '@/lib/data/store'
import { agruparPorDia, tempoRelativo } from '@/lib/notificacoes'
import type { Notification, NotificationKind } from '@/lib/types'
import { cn } from '@/lib/utils'
import { AvisosPush } from './AvisosPush'

/** Ícone e cor semântica por tipo de aviso (as cores só indicam o tipo; o título sempre diz o que é). */
const tipos: Record<NotificationKind, { icone: LucideIcon; cor: string }> = {
  gasto: { icone: Receipt, cor: 'bg-info-soft text-info' },
  meta: { icone: Target, cor: 'bg-success-soft text-success' },
  viagem: { icone: Luggage, cor: 'bg-info-soft text-info' },
  recordacao: { icone: BookOpen, cor: 'bg-success-soft text-success' },
  lembrete: { icone: BellRing, cor: 'bg-warning-soft text-warning' },
  sistema: { icone: Sparkles, cor: 'bg-muted text-muted-foreground' },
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
      if (!modoLocal && n.to_person === pessoa && !n.read_at) toast.info(n.title, { description: n.message || undefined, action: n.link ? { label: 'Ver', onClick: () => { lida(n); navegar(n.link!) } } : undefined })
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
        <IconButton label={rotuloSino(naoLidas.length)} className="size-11" onClick={() => setAberto(true)}><Bell className="size-6" aria-hidden /></IconButton>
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
                {g.itens.map((n) => {
                  const t = tipos[n.kind] ?? tipos.sistema
                  return (
                    <li key={n.id} className={cn('rounded-2xl border bg-card', !n.read_at && 'border-foreground/20')}>
                      <button type="button" onClick={() => abrir(n)} className="flex w-full items-start gap-3 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <span className={cn('relative grid size-10 shrink-0 place-items-center rounded-xl', t.cor)}>
                          <t.icone className="size-5" aria-hidden />
                          {!n.read_at && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-foreground ring-2 ring-card" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn('block text-sm leading-5', n.read_at ? 'text-muted-foreground' : 'font-semibold')}>{n.title}{!n.read_at && <span className="sr-only"> (não lida)</span>}</span>
                          {n.message && <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">{n.message}</span>}
                          <span className="mt-1 block text-xs text-muted-foreground">{tempoRelativo(n.created_at)}</span>
                        </span>
                      </button>
                      {!n.read_at && (
                        <div className="border-t px-1">
                          <Button variant="ghost" className="h-11 w-full justify-start text-muted-foreground" onClick={() => lida(n)}><Check aria-hidden />Marcar como lida</Button>
                        </div>
                      )}
                    </li>
                  )
                })}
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
                  {g.itens.map((n) => {
                    const t = tipos[n.kind] ?? tipos.sistema
                    return (
                      <li key={n.id} className="group/aviso relative">
                        <button type="button" onClick={() => abrir(n)} className="flex min-h-11 w-full cursor-pointer items-start gap-3 px-4 py-2.5 pr-14 text-left outline-none hover:bg-accent focus-visible:bg-accent">
                          <span className={cn('relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-md', t.cor)}>
                            <t.icone className="size-4" aria-hidden />
                            {!n.read_at && <span aria-hidden className="absolute -top-0.5 -left-0.5 size-2.5 rounded-full bg-foreground ring-2 ring-popover" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cn('block truncate text-sm', n.read_at ? 'text-muted-foreground' : 'font-semibold')}>{n.title}{!n.read_at && <span className="sr-only"> (não lida)</span>}</span>
                            {n.message && <span className="block text-sm text-muted-foreground">{n.message}</span>}
                            <span className="block text-xs text-muted-foreground">{tempoRelativo(n.created_at)}</span>
                          </span>
                        </button>
                        <span className="absolute top-2 right-2 flex gap-0.5 opacity-0 transition-opacity group-focus-within/aviso:opacity-100 group-hover/aviso:opacity-100">
                          {!n.read_at ? <IconButton label="Marcar como lida" size="icon-sm" onClick={() => lida(n)}><Check aria-hidden /></IconButton> : <IconButton label="Marcar como não lida" size="icon-sm" onClick={() => lida(n, false)}><MailOpen aria-hidden /></IconButton>}
                        </span>
                      </li>
                    )
                  })}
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
