import { BookOpen, LayoutDashboard, Luggage } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { secaoDe } from './nav'

const LADO = 52 // px de cada item (≥ 48)
const FOLGA = 4

/** Barra flutuante em vidro (só ícones): Visão geral, Viagens, Recordações e Perfil. O fundo do item ativo desliza entre os itens. */
export function BarraInferior() {
  const { pathname } = useLocation()
  const { pessoa, nome } = useAuth()
  const secao = secaoDe(pathname)?.id
  const itens = [
    { to: '/', rotulo: 'Visão geral', icone: LayoutDashboard, ativo: secao === 'visao' },
    { to: '/viagens', rotulo: 'Viagens', icone: Luggage, ativo: secao === 'viagens' },
    { to: '/recordacoes', rotulo: 'Recordações', icone: BookOpen, ativo: secao === 'recordacoes' },
    { to: '/config', rotulo: nome ? `Perfil de ${nome}` : 'Perfil', icone: null, ativo: pathname.startsWith('/config') },
  ]
  const indice = itens.findIndex((i) => i.ativo)
  return (
    <nav aria-label="Navegação principal" className="vidro barra-flutuante fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 rounded-full p-1.5 md:hidden">
      <ul className="relative flex items-center" style={{ gap: FOLGA }}>
        <span aria-hidden className={cn('absolute top-0 left-0 rounded-full bg-brand/15 transition-[transform,opacity] duration-300 ease-[cubic-bezier(.32,.72,0,1)]', indice < 0 && 'opacity-0')}
          style={{ width: LADO, height: LADO, transform: `translateX(${Math.max(indice, 0) * (LADO + FOLGA)}px)` }} />
        {itens.map((i) => (
          <li key={i.to}>
            <Link to={i.to} aria-label={i.rotulo} aria-current={i.ativo ? 'page' : undefined} style={{ width: LADO, height: LADO }}
              className={cn('relative grid place-items-center rounded-full outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring active:scale-95', i.ativo ? 'text-brand' : 'text-muted-foreground')}>
              {i.icone ? <i.icone className={cn('size-6 transition-transform duration-200', i.ativo && 'scale-105')} strokeWidth={i.ativo ? 2.25 : 1.75} aria-hidden />
                : <span aria-hidden className={cn('grid place-items-center rounded-full transition-opacity', !i.ativo && 'opacity-80')}><PessoaAvatar person={pessoa ?? 'hugo'} className="size-[26px] text-[10px]" /></span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
