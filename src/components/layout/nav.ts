import { BookOpen, Compass, Luggage, LayoutDashboard, Map, Target, type LucideIcon } from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean }
export type NavGrupo = { rotulo: string; itens: NavItem[] }
export const grupos: NavGrupo[] = [
  { rotulo: 'Geral', itens: [{ to: '/', label: 'Visão geral', icon: LayoutDashboard, end: true }] },
  { rotulo: 'Planejamento', itens: [
    { to: '/viagens', label: 'Viagens', icon: Luggage },
    { to: '/metas', label: 'Metas', icon: Target },
    { to: '/destinos', label: 'Destinos', icon: Compass },
  ] },
  { rotulo: 'Histórico', itens: [{ to: '/mapa', label: 'Mapa', icon: Map }, { to: '/recordacoes', label: 'Recordações', icon: BookOpen }] },
]
export const nav: NavItem[] = grupos.flatMap((g) => g.itens)

/**
 * Celular: as telas se juntam em três seções, cada uma com abas internas.
 * Visão geral (Visão geral e Metas), Viagens, Destinos e Recordações (Livros e Mapa). A conta é o quinto item da barra.
 */
export type Secao = { id: 'visao' | 'viagens' | 'destinos' | 'recordacoes'; to: string; rotulo: string; abas: { to: string; rotulo: string }[]; seletor?: boolean }
export const secoes: Secao[] = [
  // Metas fica fora do celular por enquanto (o código e os dados continuam; a rota /metas existe no desktop)
  { id: 'visao', to: '/', rotulo: 'Visão geral', abas: [{ to: '/', rotulo: 'Visão geral' }, { to: '/metas', rotulo: 'Metas' }, { to: '/acerto', rotulo: 'Acerto de contas' }] },
  { id: 'viagens', to: '/viagens', rotulo: 'Viagens', abas: [{ to: '/viagens', rotulo: 'Viagens' }] },
  // Destinos tem aba própria na barra inferior
  { id: 'destinos', to: '/destinos', rotulo: 'Destinos', abas: [{ to: '/destinos', rotulo: 'Destinos' }] },
  { id: 'recordacoes', to: '/recordacoes', rotulo: 'Recordações', seletor: true, abas: [{ to: '/recordacoes', rotulo: 'Livros' }, { to: '/mapa', rotulo: 'Mapa' }] },
]
/** Seção a que o caminho pertence (inclusive as telas de detalhe, como /viagens/123). */
export function secaoDe(pathname: string): Secao | null {
  if (pathname === '/') return secoes[0]
  return secoes.find((s) => s.abas.some((a) => a.to !== '/' && (pathname === a.to || pathname.startsWith(`${a.to}/`)))) ?? null
}
/** O caminho é exatamente uma das abas (não é tela de detalhe): só nessas o seletor aparece. */
export const ehRaizDeAba = (pathname: string) => secoes.some((s) => s.abas.some((a) => a.to === pathname))
