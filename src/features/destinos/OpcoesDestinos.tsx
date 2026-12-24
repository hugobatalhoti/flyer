import { nomePais } from '@/components/Flag'
import { GrupoDeOpcoes, opcoesDeVisao, PainelDeOpcoes, tituloDoGrupo, type Visao } from '@/components/PainelDeOpcoes'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { meses, type FiltrosDestinos, type Ordem } from '@/lib/destinos'
import type { DestinationStatus } from '@/lib/types'

type Mostrar = 'ativos' | 'visitados' | 'todos'
type Rascunho = { visao: Visao; ordem: Ordem; mostrar: Mostrar; pais: string; mes: string }

const todosStatus: DestinationStatus[] = ['sonho', 'planejando', 'reservado', 'visitado']
const padrao: Rascunho = { visao: 'quadro', ordem: 'nome', mostrar: 'ativos', pais: 'todos', mes: 'todos' }
const mostrarDe = (s: DestinationStatus[]): Mostrar => (s.length === 0 ? 'ativos' : s.length === 1 && s[0] === 'visitado' ? 'visitados' : 'todos')
const statusDe = (m: Mostrar): DestinationStatus[] => (m === 'todos' ? todosStatus : m === 'visitados' ? ['visitado'] : [])

/** Algo diferente do padrão (Quadro, por nome, só ativos, sem filtros)? Acende o ponto no botão. */
export const opcoesAlteradas = (visao: Visao, f: FiltrosDestinos) => visao !== 'quadro' || f.ordem !== 'nome' || mostrarDe(f.status) !== 'ativos' || f.pais !== 'todos' || f.mes !== 'todos'

export function OpcoesDestinos({ visao, aoVisao, f, aoFiltros, paises, flutuante }: { flutuante?: boolean; visao: Visao; aoVisao: (v: Visao) => void; f: FiltrosDestinos; aoFiltros: (p: Partial<FiltrosDestinos>) => void; paises: string[] }) {
  const atual: Rascunho = { visao, ordem: f.ordem, mostrar: mostrarDe(f.status), pais: f.pais, mes: f.mes }
  return (
    <PainelDeOpcoes titulo="Destinos" flutuante={flutuante} atual={atual} padrao={padrao} alterado={opcoesAlteradas(visao, f)}
      aoAplicar={(x) => { aoVisao(x.visao); aoFiltros({ ordem: x.ordem, status: statusDe(x.mostrar), pais: x.pais, mes: x.mes }) }}>
      {(r, mudar) => <>
        <GrupoDeOpcoes titulo="Visualização" opcoes={opcoesDeVisao} valor={r.visao} aoMudar={(visao) => mudar({ visao })} />
        <GrupoDeOpcoes titulo="Ordenar por" opcoes={[['nome', 'Nome'], ['orcamento', 'Orçamento'], ['epoca', 'Época']] as const} valor={r.ordem} aoMudar={(ordem) => mudar({ ordem })} />
        <GrupoDeOpcoes titulo="Mostrar" opcoes={[['ativos', 'Ativos'], ['visitados', 'Visitados'], ['todos', 'Todos']] as const} valor={r.mostrar} aoMudar={(mostrar) => mudar({ mostrar })} />
        <section aria-label="Filtrar por" className="grid gap-2">
          <h3 className={tituloDoGrupo}>Filtrar por</h3>
          <Select value={r.pais} onValueChange={(v) => mudar({ pais: v })}>
            <SelectTrigger aria-label="País" className="h-11 w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todos">Todos os países</SelectItem>{paises.map((c) => <SelectItem key={c} value={c}>{nomePais(c)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={r.mes} onValueChange={(v) => mudar({ mes: v })}>
            <SelectTrigger aria-label="Época ideal" className="h-11 w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todos">Qualquer época</SelectItem>{meses.map((m, i) => <SelectItem key={m} value={String(i)} className="capitalize">{m}</SelectItem>)}</SelectContent>
          </Select>
        </section>
      </>}
    </PainelDeOpcoes>
  )
}
