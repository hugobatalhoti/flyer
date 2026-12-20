import { useLocation, useNavigate } from 'react-router-dom'
import { Segmentado } from '@/components/Segmentado'
import { ehRaizDeAba, secaoDe } from './nav'

/** Celular: troca entre as telas juntas numa mesma seção (ex.: Viagens | Destinos). Não aparece no desktop nem nas telas de detalhe. */
export function SeletorDeSecao() {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const secao = secaoDe(pathname)
  if (!secao?.seletor || !ehRaizDeAba(pathname)) return null
  return (
    <div className="flex h-[4.25rem] items-center border-b bg-background px-4 md:hidden [&>*]:w-full">
      <Segmentado rotulo={`Telas de ${secao.rotulo}`} valor={pathname} aoMudar={(v) => navegar(v)} opcoes={secao.abas.map((a) => ({ valor: a.to, rotulo: a.rotulo }))} />
    </div>
  )
}
