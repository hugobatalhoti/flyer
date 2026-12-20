import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { nav } from './nav'

/** Os cinco destinos principais (o Mapa e o resto ficam no menu do hambúrguer). */
const principais = ['/', '/viagens', '/destinos', '/metas', '/recordacoes'].map((to) => nav.find((n) => n.to === to)!)

/** Barra de navegação fixa na base, só no celular. */
export function BarraInferior() {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {principais.map((i) => {
          const ativo = i.end ? pathname === i.to : pathname.startsWith(i.to)
          return (
            <li key={i.to}>
              <Link to={i.to} aria-current={ativo ? 'page' : undefined}
                className={cn('relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-1.5 pb-1 text-[11px] leading-none outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset', ativo ? 'font-medium text-brand' : 'text-muted-foreground')}>
                {ativo && <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-brand" />}
                <i.icon className="size-6" strokeWidth={ativo ? 2.25 : 1.75} aria-hidden />
                <span className="max-w-full truncate">{i.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
