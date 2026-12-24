import { useEffect } from 'react'
import { useAtalhosDeNavegacao } from '@/hooks/use-atalhos'
import { useMeuPerfil } from '@/hooks/use-meu-perfil'
import { Outlet, useLocation } from 'react-router-dom'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { completarFotos } from '@/lib/data/fotos'
import { garantirLembretes } from '@/lib/data/lembretes'
import { completarCoordenadasDoRoteiro } from '@/lib/data/geocodeRoteiro'
import { migrarLugares } from '@/lib/data/migrarLugares'
import { semearRoteiroCuritiba } from '@/lib/data/roteiroSeed'
import { sincronizarStatusDestinos, sincronizarStatusNoServidor } from '@/lib/data/statusDestinos'
import { destinations, profiles, trips } from '@/lib/data/store'
import { definirDiscreto, useDiscreto } from '@/lib/privacidade'
import { AppSidebar } from './AppSidebar'
import { Migalhas, VoltarMobile } from './Migalhas'
import { Notificacoes } from './Notificacoes'
import { PerfilMenu } from './PerfilMenu'
import { BarraInferior } from './BarraInferior'
import { SeletorDeSecao } from './SeletorDeSecao'
import { OfertaPush } from './OfertaPush'
import { PuxarParaAtualizar } from './PuxarParaAtualizar'
import { BotaoAtualizar } from './BotaoAtualizar'
import { BotaoRegistrarGasto } from './BotaoRegistrarGasto'

export function AppShell() {
  useAtalhosDeNavegacao()
  const discreto = useDiscreto()
  const cheio = useLocation().pathname === '/mapa' // o mapa ocupa a tela toda, sem margem
  const perfil = useMeuPerfil()
  // o modo discreto do perfil (guardado no servidor) vale em qualquer aparelho
  // "Ocultar valores" não tem mais botão na interface: quem tinha ligado volta a ver os valores
  useEffect(() => { definirDiscreto(false); if (perfil?.hide_values) profiles.update(perfil.id, { hide_values: false }) }, [perfil?.id, perfil?.hide_values]) // eslint-disable-line react-hooks/exhaustive-deps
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
        {/* Duas zonas: menu e caminho à esquerda; ocultar valores, avisos (e perfil ou +) à direita */}
        <header className="sticky top-0 z-30 grid min-h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b vidro-leve px-3 pt-[env(safe-area-inset-top)] md:px-6 lg:px-8">
          <div className="-ml-2 flex min-w-0 items-center gap-2 overflow-hidden pl-2">
            <VoltarMobile />
            <SidebarTrigger aria-label="Abrir ou recolher o menu" className="-ml-2 max-md:hidden [&_svg]:size-5" />
            <Separator orientation="vertical" className="mr-1 hidden h-5 sm:block" />
            <Migalhas />
          </div>
          <div className="flex items-center justify-end gap-1 max-md:gap-2">
            <BotaoAtualizar />
            <Notificacoes />
            <BotaoRegistrarGasto />
            <div className="max-md:hidden"><PerfilMenu /></div>
          </div>
        </header>
        <SeletorDeSecao />
        {/* A chave troca com o modo discreto para os valores serem redesenhados */}
        <div id="conteudo" key={String(discreto)} className={cheio ? 'w-full flex-1 pb-[var(--reserva-inf)] md:pb-0' : 'w-full flex-1 px-4 py-6 pb-[calc(var(--reserva-inf)+1.5rem)] md:px-6 md:pb-10 lg:px-8'}>
          <Outlet />
        </div>
      </SidebarInset>
      <BarraInferior />
      <PuxarParaAtualizar />
      <OfertaPush />
    </SidebarProvider>
  )
}

