import { Menu } from 'lucide-react'
import { useEffect } from 'react'
import { useAtalhosDeNavegacao } from '@/hooks/use-atalhos'
import { useMeuPerfil } from '@/hooks/use-meu-perfil'
import { Outlet, useLocation } from 'react-router-dom'
import { IconButton } from '@/components/IconButton'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { completarFotos } from '@/lib/data/fotos'
import { garantirLembretes } from '@/lib/data/lembretes'
import { completarCoordenadasDoRoteiro } from '@/lib/data/geocodeRoteiro'
import { migrarLugares } from '@/lib/data/migrarLugares'
import { semearRoteiroCuritiba } from '@/lib/data/roteiroSeed'
import { sincronizarStatusDestinos, sincronizarStatusNoServidor } from '@/lib/data/statusDestinos'
import { destinations, trips } from '@/lib/data/store'
import { definirDiscreto, useDiscreto } from '@/lib/privacidade'
import { AppSidebar } from './AppSidebar'
import { Migalhas } from './Migalhas'
import { Notificacoes } from './Notificacoes'
import { PerfilMenu } from './PerfilMenu'
import { BarraInferior } from './BarraInferior'
import { CampoPesquisa, IconePesquisa, Pesquisa } from './Pesquisa'

export function AppShell() {
  useAtalhosDeNavegacao()
  const discreto = useDiscreto()
  const cheio = useLocation().pathname === '/mapa' // o mapa ocupa a tela toda, sem margem
  const perfil = useMeuPerfil()
  // o modo discreto do perfil (guardado no servidor) vale em qualquer aparelho
  useEffect(() => { if (perfil) definirDiscreto(perfil.hide_values) }, [perfil?.id, perfil?.hide_values]) // eslint-disable-line react-hooks/exhaustive-deps
  // Reforço do agendamento diário: ao abrir o app, garante os lembretes de contagem regressiva
  useEffect(() => { const t = setTimeout(() => void garantirLembretes(), 1500); return () => clearTimeout(t) }, [])
  // Status dos destinos acompanha as viagens (idempotente): roda ao abrir e sempre que viagens ou destinos mudam
  const viagensAgora = trips.useRows(), destinosAgora = destinations.useRows()
  useEffect(() => { sincronizarStatusDestinos() }, [viagensAgora, destinosAgora])
  // Viagem já concluída a Foz do Iguaçu (planilha de gastos + primeiro livro de Recordações): cadastra uma única vez
  // Nomes dos lugares no padrão "Cidade, UF" (preenche estados que faltam e tira parênteses), sem apagar nada
  useEffect(() => { const t = setTimeout(() => void migrarLugares(), 1800); return () => clearTimeout(t) }, [destinosAgora.length])
  useEffect(() => { const t = setTimeout(() => semearRoteiroCuritiba(), 800); return () => clearTimeout(t) }, [viagensAgora])
  useEffect(() => { const t = setTimeout(() => void completarCoordenadasDoRoteiro(), 4000); return () => clearTimeout(t) }, [viagensAgora])
  useEffect(() => { void sincronizarStatusNoServidor(); const t = setTimeout(() => void completarFotos(), 3000); return () => clearTimeout(t) }, [])
  return (
    <SidebarProvider>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-background focus:px-4 focus:py-3 focus:shadow">Ir para o conteúdo</a>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        {/* Três zonas: menu e caminho à esquerda, pesquisa centralizada, ações à direita */}
        <header className="sticky top-0 z-30 grid h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b bg-background px-3 pt-[env(safe-area-inset-top)] md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)_minmax(0,1fr)] md:px-4">
          <div className="flex min-w-0 items-center gap-2 overflow-hidden">
            <Hamburguer />
            <SidebarTrigger aria-label="Abrir ou recolher o menu" className="max-md:hidden" />
            <Separator orientation="vertical" className="mr-1 hidden h-5 sm:block" />
            <Migalhas />
          </div>
          <CampoPesquisa />
          <div className="flex items-center justify-end gap-1">
            <IconePesquisa />
            <Notificacoes />
            <PerfilMenu />
          </div>
        </header>
        <Pesquisa />
        {/* A chave troca com o modo discreto para os valores serem redesenhados */}
        <div id="conteudo" key={String(discreto)} className={cheio ? 'w-full flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0' : 'w-full flex-1 px-4 py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:px-6 md:pb-10 lg:px-8'}>
          <Outlet />
        </div>
      </SidebarInset>
      <BarraInferior />
    </SidebarProvider>
  )
}

/** Celular: o ícone de hambúrguer abre o menu completo (inclui o Mapa), que não cabe na barra inferior. */
function Hamburguer() {
  const { toggleSidebar } = useSidebar()
  return <IconButton label="Abrir o menu" onClick={toggleSidebar} className="size-11 md:hidden"><Menu className="size-6" aria-hidden /></IconButton>
}
