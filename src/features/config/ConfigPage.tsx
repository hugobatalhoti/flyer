import { ChevronRight, HandCoins, LogOut, WifiOff } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { Carregavel } from '@/components/States'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useDesktop } from '@/hooks/use-media-query'
import { useAuth } from '@/lib/auth'
import { supabaseConfigurado } from '@/lib/data/supabase'
import { cn } from '@/lib/utils'
import { AparenciaSecao, ContaSecao, DadosSecao, NotificacoesSecao, PrivacidadeSecao } from './SecoesConteudo'
import { secoesConfig, type SecaoConfig } from './secoes'

const conteudo: Record<string, () => React.JSX.Element> = { conta: ContaSecao, aparencia: AparenciaSecao, notificacoes: NotificacoesSecao, privacidade: PrivacidadeSecao, dados: DadosSecao }
const antigas: Record<string, string> = { perfil: 'conta' } // links antigos: /config?aba=perfil

/** Linha da lista no estilo do WhatsApp: ícone, título, detalhe e seta. */
function Linha({ to, icone: Icone, titulo, detalhe, ativa }: { to: string; icone: SecaoConfig['icone']; titulo: string; detalhe: string; ativa?: boolean }) {
  return (
    <Link to={to} aria-current={ativa ? 'page' : undefined} className={cn('flex min-h-16 items-center gap-4 px-4 py-3 outline-none transition-colors hover:bg-accent/60 focus-visible:bg-accent active:bg-accent', ativa && 'bg-accent')}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-foreground"><Icone className="size-5" aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-base leading-5 font-medium">{titulo}</span>
        <span className="mt-0.5 block truncate text-sm leading-5 text-muted-foreground">{detalhe}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  )
}

function Lista({ atual }: { atual?: string }) {
  const { sair, modoLocal } = useAuth()
  const grupos: { titulo: string; itens: (SecaoConfig | { id: string; to: string; titulo: string; detalhe: string; icone: SecaoConfig['icone'] })[] }[] = [
    { titulo: 'Conta', itens: secoesConfig.filter((s) => s.grupo === 'Conta') },
    { titulo: 'Finanças', itens: [{ id: 'acerto', to: '/acerto', titulo: 'Acerto de contas', detalhe: 'Quem deve a quem, por viagem', icone: HandCoins }] },
    { titulo: 'Preferências', itens: secoesConfig.filter((s) => s.grupo === 'Preferências') },
    { titulo: 'Dados', itens: secoesConfig.filter((s) => s.grupo === 'Dados') },
  ]
  return (
    <nav aria-label="Perfil e configurações" className="grid gap-5">
      {grupos.map((g) => (
        <section key={g.titulo} aria-label={g.titulo}>
          <h2 className="mb-1.5 px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.titulo}</h2>
          <div className="divide-y overflow-hidden rounded-2xl border bg-card">
            {g.itens.map((s) => <Linha key={s.id} to={'to' in s ? s.to : `/config/${s.id}`} icone={s.icone} titulo={s.titulo} detalhe={s.detalhe} ativa={atual === s.id} />)}
          </div>
        </section>
      ))}
      {!modoLocal && <Button variant="outline" className="h-12 w-full justify-start gap-4 rounded-2xl px-4 text-destructive" onClick={() => void sair()}><LogOut aria-hidden />Sair da conta</Button>}
    </nav>
  )
}

/** Topo do perfil: foto grande, nome e e-mail. Leva à tela da conta. */
function Topo() {
  const { nome, email, pessoa } = useAuth()
  return (
    <Link to="/config/conta" className="mb-6 flex items-center gap-4 rounded-2xl p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <PessoaAvatar person={pessoa ?? 'hugo'} className="size-20 text-2xl" />
      <span className="min-w-0">
        <span className="block truncate text-xl font-semibold">{nome}</span>
        <span className="block truncate text-sm text-muted-foreground">{email ?? 'Modo local, sem login'}</span>
      </span>
    </Link>
  )
}

export function ConfigPage() {
  const { secao } = useParams()
  const desktop = useDesktop()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const aba = params.get('aba')
  useEffect(() => { if (aba) navegar(`/config/${antigas[aba] ?? aba}`, { replace: true }) }, [aba, navegar])
  const valida = !!secao && secao in conteudo
  if (secao && !valida) return <Navigate to="/config" replace />
  const Painel = conteudo[secao ?? 'conta']

  const aviso = !supabaseConfigurado && (
    <Alert className="mb-4">
      <WifiOff className="size-4" aria-hidden />
      <AlertTitle>Modo local</AlertTitle>
      <AlertDescription>O app ainda não está conectado ao Supabase, então os dados ficam só neste aparelho. Veja o README para conectar e compartilhar com a Cecília.</AlertDescription>
    </Alert>
  )

  if (!desktop) {
    return (
      <>
        <PageHeader titulo={secao ? secoesConfig.find((s) => s.id === secao)?.titulo ?? 'Perfil' : 'Perfil'} />
        <Carregavel>
          {aviso}
          {secao ? <div className="grid gap-4"><Painel /></div> : <><Topo /><Lista /></>}
        </Carregavel>
      </>
    )
  }
  return (
    <>
      <PageHeader titulo="Configurações" descricao="Conta, aparência, notificações, privacidade e dados." />
      <Carregavel>
        {aviso}
        <div className="grid items-start gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div><Topo /><Lista atual={secao ?? 'conta'} /></div>
          <div className="grid max-w-2xl gap-4"><Painel /></div>
        </div>
      </Carregavel>
    </>
  )
}
