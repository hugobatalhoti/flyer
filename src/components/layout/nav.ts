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
