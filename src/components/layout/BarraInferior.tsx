import type { ComponentType, SVGProps } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { IconeDestinos, IconeRecordacoes, IconeViagens, IconeVisaoGeral } from './IconesDaBarra'
import { secaoDe } from './nav'

type Icone = ComponentType<SVGProps<SVGSVGElement> & { cheio?: boolean }>

/**
 * Barra inferior do celular: flutua com o mesmo recuo lateral do conteúdo, em vidro com blur forte, só com ícones.
 * Item ativo = ícone preenchido em preto (claro) ou branco (escuro); inativos = traço cinza. Nada de cor da marca aqui.
 */
export function BarraInferior() {
  const { pathname } = useLocation()
  const { pessoa, nome } = useAuth()
  const secao = secaoDe(pathname)?.id
  const itens: { to: string; rotulo: string; icone: Icone | null; ativo: boolean }[] = [
    { to: '/', rotulo: 'Visão geral', icone: IconeVisaoGeral, ativo: secao === 'visao' },
    { to: '/viagens', rotulo: 'Viagens', icone: IconeViagens, ativo: secao === 'viagens' },
    { to: '/destinos', rotulo: 'Destinos', icone: IconeDestinos, ativo: secao === 'destinos' },
    { to: '/recordacoes', rotulo: 'Recordações', icone: IconeRecordacoes, ativo: secao === 'recordacoes' },
    { to: '/config', rotulo: nome ? `Conta de ${nome}` : 'Conta', icone: null, ativo: pathname.startsWith('/config') },
  ]
  return (
    <nav aria-label="Navegação principal" className="vidro-forte barra-flutuante fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 h-16 rounded-[28px] md:hidden">
      <ul className="grid h-full grid-cols-5">
        {itens.map((i) => (
          <li key={i.to} className="min-w-0">
            <Link to={i.to} aria-label={i.rotulo} aria-current={i.ativo ? 'page' : undefined}
              className={cn('group grid h-full place-items-center rounded-[28px] outline-none focus-visible:ring-2 focus-visible:ring-ring', i.ativo ? 'text-foreground' : 'text-muted-foreground')}>
              <span className="grid size-11 place-items-center transition-transform duration-200 ease-out group-active:scale-90">
                {i.icone
                  ? <i.icone cheio={i.ativo} className={cn('size-[26px] transition-[transform,opacity] duration-200', i.ativo && 'scale-105')} />
                  : <PessoaAvatar person={pessoa ?? 'hugo'} className={cn('size-[28px] text-[10px] transition-opacity', !i.ativo && 'opacity-70')} />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
