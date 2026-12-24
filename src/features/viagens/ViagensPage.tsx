import { Luggage, MoreHorizontal, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Flag, nomePais } from '@/components/Flag'
import { IconButton } from '@/components/IconButton'
import { PageHeader } from '@/components/PageHeader'
import { GrupoDeOpcoes, opcoesDeVisao, PainelDeOpcoes, useVisao, type Visao } from '@/components/PainelDeOpcoes'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CardComFoto, GrupoDeCards, linkQueCobre, TelaDeCards } from '@/components/Vitrine'
import { CapaDaViagem } from '@/features/destinos/CapasLigadas'
import { useDesktop } from '@/hooks/use-media-query'
import { useNovoPorUrl } from '@/hooks/use-novo'
import { useRolagemDaLista } from '@/hooks/use-rolagem-da-lista'
import { useAuth } from '@/lib/auth'
import { expenses, trips } from '@/lib/data/store'
import { periodoCompacto } from '@/lib/datas'
import { formatarMoeda, gastoDaViagem } from '@/lib/finance'
import { labels, type Trip } from '@/lib/types'
import { agruparViagens, type Mostrar, type OrdemDasViagens } from '@/lib/viagens'
import { CabecalhoDaViagem, FatosDaViagem, useTotalDoCasal } from './FatosDaViagem'
import { TripFormDialog } from './TripForm'

type Opcoes = { visao: Visao; ordem: OrdemDasViagens; mostrar: Mostrar }
const padrao: Opcoes = { visao: 'quadro', ordem: 'data', mostrar: 'todas' }

const LinkViagem = ({ t }: { t: Trip }) => <Link to={`/viagens/${t.id}`} className={linkQueCobre}>{t.name}</Link>
function useValores(t: Trip) {
  const gasto = gastoDaViagem(t, expenses.useRows().filter((g) => g.trip_id === t.id))
  return { gasto, total: useTotalDoCasal(t, gasto) }
}

function CardDaViagem({ t, carrossel, aoEditar }: { t: Trip; carrossel: boolean; aoEditar: () => void }) {
  const { gasto, total } = useValores(t)
  return (
    <CardComFoto carrossel={carrossel} cabecalho={<CabecalhoDaViagem viagem={t} link={<LinkViagem t={t} />} />}
      foto={(c) => <CapaDaViagem viagem={t} className={c} />}
      menu={<IconButton label={`Opções de ${t.name}`} variant="secondary" className="absolute top-2 right-2 z-10 rounded-dentro" onClick={aoEditar}><MoreHorizontal aria-hidden /></IconButton>}>
      <FatosDaViagem viagem={t} />
      <div className="mt-auto grid gap-3">
        <dl className="grid grid-cols-2 gap-x-4 text-sm">
          <div className="min-w-0"><dt className="text-muted-foreground">Para o casal</dt><dd className="font-medium tabular-nums">{total > 0 ? formatarMoeda(total) : 'A definir'}</dd></div>
          <div className="min-w-0"><dt className="text-muted-foreground">Gasto</dt><dd className="font-medium tabular-nums"><AnimatedNumber valor={gasto} /></dd></div>
        </dl>
        <Progress value={total > 0 ? Math.min(100, (gasto / total) * 100) : 0} aria-label="Gasto em relação ao total do casal" />
      </div>
    </CardComFoto>
  )
}

function LinhaDaViagem({ t, aoEditar }: { t: Trip; aoEditar: () => void }) {
  const { gasto, total } = useValores(t)
  return (
    <TableRow className="relative">
      <TableCell><CapaDaViagem viagem={t} zoom={false} className="aspect-video h-12 rounded-md" /></TableCell>
      <TableCell className="font-medium"><span className="flex items-center gap-2"><Flag code={t.country_code} /><LinkViagem t={t} /></span></TableCell>
      <TableCell className="hidden md:table-cell">{nomePais(t.country_code)}</TableCell>
      <TableCell><Badge variant="secondary">{labels.tripStatus[t.status]}</Badge></TableCell>
      <TableCell className="hidden sm:table-cell">{periodoCompacto(t.start_date, t.end_date)}</TableCell>
      <TableCell className="hidden text-right tabular-nums sm:table-cell">{total > 0 ? formatarMoeda(total) : 'A definir'}</TableCell>
      <TableCell className="hidden text-right tabular-nums lg:table-cell">{formatarMoeda(gasto)}</TableCell>
      <TableCell><IconButton label={`Opções de ${t.name}`} variant="secondary" className="relative z-10 size-8" onClick={aoEditar}><MoreHorizontal aria-hidden /></IconButton></TableCell>
    </TableRow>
  )
}

export function ViagensPage() {
  const desktop = useDesktop()
  const { pessoa } = useAuth()
  const lista = trips.useRows()
  const [visao, setVisao] = useVisao('viagens', pessoa)
  const [f, setF] = useState<Omit<Opcoes, 'visao'>>({ ordem: 'data', mostrar: 'todas' })
  const [params, setParams] = useSearchParams()
  const destinoParam = params.get('destino') ?? undefined
  const [novo, setNovo] = useNovoPorUrl()
  const [editando, setEditando] = useState<Trip>()
  const grupos = agruparViagens(lista, f)
  const raiz = useRolagemDaLista('viagens', grupos.length > 0)
  const opcoes = (flutuante: boolean) => lista.length > 0 && (
    <PainelDeOpcoes titulo="Viagens" flutuante={flutuante} atual={{ visao, ...f }} padrao={padrao} alterado={visao !== padrao.visao || f.ordem !== padrao.ordem || f.mostrar !== padrao.mostrar}
      aoAplicar={({ visao: v, ...resto }) => { setVisao(v); setF(resto) }}>
      {(r, mudar) => <>
        <GrupoDeOpcoes titulo="Visualização" opcoes={opcoesDeVisao} valor={r.visao} aoMudar={(v) => mudar({ visao: v })} />
        <GrupoDeOpcoes titulo="Ordenar por" opcoes={[['data', 'Data'], ['nome', 'Nome']] as const} valor={r.ordem} aoMudar={(ordem) => mudar({ ordem })} />
        <GrupoDeOpcoes titulo="Mostrar" opcoes={[['todas', 'Todas'], ['proximas', 'Próximas'], ['concluidas', 'Concluídas']] as const} valor={r.mostrar} aoMudar={(mostrar) => mudar({ mostrar })} />
      </>}
    </PainelDeOpcoes>
  )

  return (
    <TelaDeCards raiz={raiz}
      topo={<PageHeader compacto titulo="Viagens" descricao={desktop ? 'Cada viagem reúne gastos, orçamento, roteiro e checklist.' : undefined}
        acao={<div className="flex items-center justify-end gap-2 max-md:hidden"><Button onClick={() => setNovo(true)}><Plus aria-hidden />Nova viagem</Button>{opcoes(false)}</div>} />}
      acoes={<><Button className="h-12 gap-2 rounded-full px-6 shadow-lg" onClick={() => setNovo(true)}><Plus aria-hidden />Nova viagem</Button>{opcoes(true)}</>}>
      <Carregavel>
        {lista.length === 0 ? (
          <EmptyState icone={Luggage} titulo="Nenhuma viagem por aqui" texto="Crie a primeira viagem para registrar gastos, roteiro e metas." acao={<Button variant="outline" onClick={() => setNovo(true)}>Criar viagem</Button>} />
        ) : grupos.length === 0 ? (
          <EmptyState icone={SearchX} titulo="Nenhuma viagem com esses filtros" texto="Limpe os filtros para ver todas as viagens." acao={<Button variant="outline" onClick={() => setF({ ordem: 'data', mostrar: 'todas' })}>Limpar filtros</Button>} />
        ) : visao === 'quadro' ? (
          <div data-rolagem className="grid min-h-0 flex-1 content-start gap-8 max-md:-mx-4 max-md:overflow-x-hidden max-md:overflow-y-auto max-md:pb-[4.5rem] max-md:[container-type:size]">
            {grupos.map((g) => (
              <GrupoDeCards key={g.chave} id={`viagens-${g.chave}`} titulo={g.titulo} carrossel={!desktop}>
                {g.viagens.map((t) => <CardDaViagem key={t.id} t={t} carrossel={!desktop} aoEditar={() => setEditando(t)} />)}
              </GrupoDeCards>
            ))}
          </div>
        ) : (
          <div data-rolagem className="min-h-0 flex-1 max-md:overflow-y-auto max-md:p-px">
            <div className="rounded-xl ring-1 ring-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24"><span className="sr-only">Foto</span></TableHead><TableHead>Viagem</TableHead><TableHead className="hidden md:table-cell">País</TableHead><TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell">Datas</TableHead><TableHead className="hidden text-right sm:table-cell">Para o casal</TableHead><TableHead className="hidden text-right lg:table-cell">Gasto</TableHead><TableHead className="w-12"><span className="sr-only">Opções</span></TableHead>
                  </TableRow>
                </TableHeader>
                {grupos.map((g) => (
                  <TableBody key={g.chave}>
                    <TableRow className="bg-muted/50 hover:bg-muted/50"><th scope="rowgroup" colSpan={8} className="px-4 py-2 text-left text-sm font-semibold">{g.titulo}</th></TableRow>
                    {g.viagens.map((t) => <LinhaDaViagem key={t.id} t={t} aoEditar={() => setEditando(t)} />)}
                  </TableBody>
                ))}
              </Table>
            </div>
          </div>
        )}
      </Carregavel>
      <TripFormDialog aberto={!!editando} aoMudar={(a) => !a && setEditando(undefined)} trip={editando} />
      <TripFormDialog aberto={novo || !!destinoParam} aoMudar={(a) => { if (!a) { setNovo(false); if (destinoParam) setParams({}) } }} destinoId={destinoParam} />
    </TelaDeCards>
  )
}
