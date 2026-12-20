import { BookOpen, LayoutDashboard, Luggage } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { secaoDe } from './nav'

/** Barra flutuante na base do celular: Visão geral, Viagens, Recordações e Perfil. Metas, Destinos e Mapa vivem dentro das seções. */
export function BarraInferior() {
  const { pathname } = useLocation()
  const { pessoa } = useAuth()
  const secao = secaoDe(pathname)?.id
  const itens = [
    { to: '/', rotulo: 'Visão geral', icone: LayoutDashboard, ativo: secao === 'visao' },
    { to: '/viagens', rotulo: 'Viagens', icone: Luggage, ativo: secao === 'viagens' },
    { to: '/recordacoes', rotulo: 'Recordações', icone: BookOpen, ativo: secao === 'recordacoes' },
  ]
  const perfilAtivo = pathname.startsWith('/config')
  const base = 'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-xs leading-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring'
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-2xl border bg-background/90 p-1.5 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden">
      <ul className="grid grid-cols-4 gap-1">
        {itens.map((i) => (
          <li key={i.to}>
            <Link to={i.to} aria-current={i.ativo ? 'page' : undefined} className={cn(base, i.ativo ? 'bg-brand/12 font-medium text-brand' : 'text-muted-foreground')}>
              <i.icone className="size-6" strokeWidth={i.ativo ? 2.25 : 1.75} aria-hidden />
              <span>{i.rotulo}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/config" aria-current={perfilAtivo ? 'page' : undefined} className={cn(base, perfilAtivo ? 'bg-brand/12 font-medium text-brand' : 'text-muted-foreground')}>
            <span aria-hidden className="contents"><PessoaAvatar person={pessoa ?? 'hugo'} className={cn('size-6 text-[10px]', perfilAtivo && 'ring-2 ring-brand ring-offset-1 ring-offset-background')} /></span>
            <span>Perfil</span>
          </Link>
        </li>
      </ul>
    </nav>
  )
}
