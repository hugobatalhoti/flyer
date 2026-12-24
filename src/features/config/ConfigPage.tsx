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
import { AparenciaSecao, ContaSecao, DadosSecao, NotificacoesSecao } from './SecoesConteudo'
import { secoesConfig, type SecaoConfig } from './secoes'

const conteudo: Record<string, () => React.JSX.Element> = { conta: ContaSecao, aparencia: AparenciaSecao, notificacoes: NotificacoesSecao, dados: DadosSecao }
const antigas: Record<string, string> = { perfil: 'conta' } // links antigos: /config?aba=perfil

/** Botão de linha (celular): fundo cinza suave, raio generoso, ícone à esquerda, título e seta discreta. Sem divisórias. */
function Linha({ to, icone: Icone, titulo }: { to: string; icone: SecaoConfig['icone']; titulo: string; detalhe?: string }) {
  return (
    <Link to={to} className="flex min-h-14 items-center gap-4 rounded-2xl bg-muted/60 px-4 py-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring active:bg-muted">
      <Icone className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-base font-medium">{titulo}</span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
    </Link>
  )
}

const gruposDaLista = (): { titulo: string; itens: { id: string; to: string; titulo: string; detalhe: string; icone: SecaoConfig['icone'] }[] }[] => {
  const de = (g: SecaoConfig['grupo']) => secoesConfig.filter((s) => s.grupo === g).map((s) => ({ id: s.id, to: `/config/${s.id}`, titulo: s.titulo, detalhe: s.detalhe, icone: s.icone }))
  return [
    { titulo: 'Conta', itens: de('Conta') },
    { titulo: 'Finanças', itens: [{ id: 'acerto', to: '/acerto', titulo: 'Acerto de contas', detalhe: 'Quem deve a quem, por viagem', icone: HandCoins }] },
    { titulo: 'Preferências', itens: de('Preferências') },
    { titulo: 'Dados', itens: de('Dados') },
  ]
}

function ListaMobile() {
  const { sair, modoLocal } = useAuth()
  return (
    <nav aria-label="Perfil e configurações" className="grid gap-6">
      {gruposDaLista().map((g) => (
        <section key={g.titulo} aria-label={g.titulo}>
          <h2 className="mb-2 px-1 text-xs font-medium text-muted-foreground">{g.titulo}</h2>
          <div className="grid gap-3">{g.itens.map((s) => <Linha key={s.id} to={s.to} icone={s.icone} titulo={s.titulo} detalhe={s.detalhe} />)}</div>
        </section>
      ))}
      {!modoLocal && <button type="button" onClick={() => void sair()} className="flex min-h-14 items-center gap-4 rounded-2xl bg-muted/60 px-4 text-left font-medium text-destructive outline-none focus-visible:bg-accent active:bg-accent"><LogOut className="size-5" aria-hidden />Sair da conta</button>}
    </nav>
  )
}

/** Navegação lateral do desktop: itens com ícone; o ativo fica em destaque neutro. */
function NavegacaoLateral({ atual }: { atual: string }) {
  const { sair, modoLocal } = useAuth()
  return (
    <nav aria-label="Configurações" className="grid content-start gap-5 p-3">
      {gruposDaLista().map((g) => (
        <section key={g.titulo} aria-label={g.titulo} className="grid gap-1">
          <h2 className="px-3 pb-1 text-xs font-medium text-muted-foreground">{g.titulo}</h2>
          {g.itens.map((s) => (
            <Link key={s.id} to={s.to} aria-current={atual === s.id ? 'page' : undefined} className={cn('flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring', atual === s.id ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:text-foreground')}>
              <s.icone className="size-4 shrink-0" aria-hidden />{s.titulo}
            </Link>
          ))}
        </section>
      ))}
      {!modoLocal && <Button variant="ghost" className="justify-start gap-3 px-3 text-destructive hover:text-destructive" onClick={() => void sair()}><LogOut aria-hidden />Sair da conta</Button>}
    </nav>
  )
}

/** Topo do perfil: no celular, foto grande centralizada com nome e e-mail embaixo; no desktop, versão compacta na lateral. */
function Topo({ compacto }: { compacto?: boolean }) {
  const { nome, email, pessoa } = useAuth()
  return (
    <Link to="/config/conta" className={cn('rounded-2xl p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring', compacto ? 'mb-2 flex items-center gap-3' : 'mb-8 grid justify-items-center gap-1 text-center')}>
      <PessoaAvatar person={pessoa ?? 'hugo'} className={compacto ? 'size-12 text-base' : 'mb-2 size-28 text-4xl'} />
      <span className="min-w-0 max-w-full">
        <span className={cn('block truncate font-semibold', compacto ? 'text-base' : 'text-xl')}>{nome}</span>
        <span className={cn('block truncate text-muted-foreground', compacto ? 'text-sm' : 'text-xs')}>{email ?? 'Modo local, sem login'}</span>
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
          {secao ? <div className="painel-plano grid gap-6"><Painel /></div> : <><Topo /><ListaMobile /></>}
        </Carregavel>
      </>
    )
  }
  return (
    <>
      <PageHeader titulo="Configurações" descricao="Conta, aparência, notificações, privacidade e dados." />
      <Carregavel>
        {aviso}
        <div className="grid min-h-[32rem] max-w-5xl overflow-hidden rounded-2xl ring-1 ring-border bg-card text-card-foreground md:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="border-r bg-muted/40">
            <div className="p-3 pb-0"><Topo compacto /></div>
            <NavegacaoLateral atual={secao ?? 'conta'} />
          </aside>
          <section aria-label={secoesConfig.find((x) => x.id === (secao ?? 'conta'))?.titulo} className="min-w-0 p-6 lg:p-8">
            <div className="painel-plano grid max-w-2xl gap-6"><Painel /></div>
          </section>
        </div>
      </Carregavel>
    </>
  )
}
