import { ArrowLeft, Check, Info, Minus, Moon } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { compararCategoria, diasDaViagem, itensVisiveis, noitesDaViagem, proporcao, textoDiferenca, totalAdicionais, totalCasal, valorBase, valorPorDia, valorPorPessoa } from '@/lib/budgets'
import { avisosDeHorario, duracaoTotal, formatarDuracao, formatarTempoNoDestino, rotuloConexoes, tempoNoDestino, textoCompensa, type Aviso } from '@/lib/horarios'
import { formatarMoeda } from '@/lib/finance'
import { labels, type Budget, type BudgetCategory, type Trip } from '@/lib/types'

const nota = (n: number | null) => (n == null ? 'Sem nota' : `${String(n).replace('.', ',')} de 10`)
const cinza = '[&_[data-slot=progress-indicator]]:!bg-muted-foreground'

/** Barra fina proporcional ao maior valor da linha: cinza, e na cor da marca só para o melhor. */
const Barra = ({ pct, melhor, rotulo }: { pct: number; melhor: boolean; rotulo: string }) => <Progress value={pct} aria-label={rotulo} className={`mt-1.5 ml-auto h-1 w-full ${melhor ? '' : cinza}`} />

export function ComparacaoOrcamentos({ orcamentos, categoria, viagem, aoVoltar }: { orcamentos: Budget[]; categoria: BudgetCategory; viagem: Trip; aoVoltar: () => void }) {
  const c = compararCategoria(orcamentos)
  const [mostrarIguais, setMostrarIguais] = useState(false)
  const noites = noitesDaViagem(viagem.start_date, viagem.end_date)
  const dias = diasDaViagem(viagem.start_date, viagem.end_date)
  const total = (o: Budget) => totalCasal(o)
  const porNoiteOuDia = categoria === 'hospedagem' ? { rotulo: 'Por noite', valor: (o: Budget) => total(o) / noites } : categoria === 'pacote' ? { rotulo: 'Por dia', valor: (o: Budget) => valorPorDia(total(o), dias) } : null
  const maiorTotal = Math.max(...orcamentos.map(total)), maiorNota = Math.max(0, ...orcamentos.map((o) => o.quality ?? 0))
  const incluso = itensVisiveis(c.incluso, mostrarIguais)
  const colunas = orcamentos.length
  const maisBaratoRef = orcamentos.reduce((a, b) => (total(b) < total(a) ? b : a))
  const conex = orcamentos.map((o) => (o.schedule.conexoes == null ? null : Number(o.schedule.conexoes))).filter((n): n is number => n != null)
  const menorConexoes = conex.length ? Math.min(...conex) : null
  const conexoesDiferem = new Set(conex).size > 1

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" onClick={aoVoltar}><ArrowLeft aria-hidden />Voltar aos orçamentos</Button>
        <h3 className="text-lg font-semibold">Comparar · {labels.budgetCategory[categoria]}</h3>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Lado a lado</CardTitle><CardDescription>Valores em reais para o casal, na categoria {labels.budgetCategory[categoria].toLowerCase()}.</CardDescription></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead><span className="sr-only">Item</span></TableHead>
                {orcamentos.map((o) => (
                  <TableHead key={o.id} className="min-w-40 text-right whitespace-normal">
                    <span className="block text-foreground">{o.name}</span>
                    <span className="block text-xs font-normal">{o.kind}</span>
                    {o.chosen && <span className="inline-flex items-center gap-1 text-xs font-normal"><Check aria-hidden className="size-3" />Escolhido</span>}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <Linha rotulo="Valor base" celulas={orcamentos.map((o) => formatarMoeda(valorBase(o)))} ids={orcamentos} />
              <TableRow>
                <TableHead scope="row" className="font-normal text-foreground">Custos adicionais</TableHead>
                {orcamentos.map((o) => {
                  const ad = totalAdicionais(o), itens = o.extras ?? []
                  return (
                    <TableCell key={o.id} className="text-right whitespace-normal">
                      {itens.length === 0 ? <span className="text-muted-foreground">Nenhum</span> : (
                        <Tooltip>
                          <TooltipTrigger asChild><button type="button" className="inline-flex items-center gap-1 rounded-sm underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">{formatarMoeda(ad)}<Info className="size-3.5 text-muted-foreground" aria-hidden /><span className="sr-only">Ver os {itens.length} itens de {o.name}</span></button></TooltipTrigger>
                          <TooltipContent className="max-w-64">
                            <ul className="grid gap-0.5 text-left">{itens.map((e) => <li key={e.id} className="flex justify-between gap-3"><span>{e.name}{e.per_person ? ' (por pessoa)' : ''}</span><span>{formatarMoeda(e.amount * (o.currency === 'BRL' ? 1 : o.exchange_rate) * (e.per_person ? 2 : 1))}</span></li>)}</ul>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </TableCell>
                  )
                })}
              </TableRow>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead scope="row" className="text-foreground">Total com adicionais</TableHead>
                {orcamentos.map((o) => {
                  const barato = c.maisBarato === o.id, texto = textoDiferenca(c.diferenca[o.id], formatarMoeda)
                  return (
                    <TableCell key={o.id} className="text-right align-top whitespace-normal">
                      <AnimatedNumber valor={total(o)} formato="moeda" className="block text-lg font-semibold" />
                      <span className="mt-0.5 block min-h-5 text-sm text-muted-foreground">{barato ? <Badge variant="success" className="px-1.5 py-0 text-[11px]">Mais barato</Badge> : texto}</span>
                      <Barra pct={proporcao(total(o), maiorTotal)} melhor={barato} rotulo={`Total de ${o.name} em relação ao mais caro`} />
                    </TableCell>
                  )
                })}
              </TableRow>
              <Linha rotulo="Por pessoa" celulas={orcamentos.map((o) => formatarMoeda(valorPorPessoa(total(o))))} ids={orcamentos} />
              {porNoiteOuDia && <Linha rotulo={porNoiteOuDia.rotulo} celulas={orcamentos.map((o) => formatarMoeda(porNoiteOuDia.valor(o)))} ids={orcamentos} />}
              <TableRow>
                <TableHead scope="row" className="font-normal text-foreground">Nota de qualidade</TableHead>
                {orcamentos.map((o) => (
                  <TableCell key={o.id} className="text-right align-top whitespace-normal">
                    <span className="block text-sm">{nota(o.quality)}</span>
                    {o.quality != null && <Barra pct={proporcao(o.quality, maiorNota)} melhor={c.melhorNota === o.id} rotulo={`Nota de ${o.name} em relação à maior`} />}
                  </TableCell>
                ))}
              </TableRow>

              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead scope="row" className="text-foreground">Incluso</TableHead>
                <TableCell colSpan={colunas} className="text-right">
                  <span className="inline-flex items-center gap-2"><Label htmlFor="iguais" className="font-normal">Mostrar itens iguais</Label><Switch id="iguais" checked={mostrarIguais} onCheckedChange={setMostrarIguais} /></span>
                </TableCell>
              </TableRow>
              {incluso.length === 0 && <TableRow className="hover:bg-transparent"><TableCell colSpan={colunas + 1} className="text-sm whitespace-normal text-muted-foreground">{c.incluso.length === 0 ? 'Nenhuma opção tem itens incluídos.' : 'As opções incluem exatamente os mesmos itens.'}</TableCell></TableRow>}
              {incluso.map((l) => (
                <TableRow key={l.item}>
                  <TableHead scope="row" className="font-normal whitespace-normal text-foreground">{l.item}</TableHead>
                  {orcamentos.map((o) => (
                    <TableCell key={o.id} className="text-right">
                      {l.presentes.includes(o.id)
                        ? <><Check className="ml-auto size-4" aria-hidden /><span className="sr-only">{o.name}: incluso</span></>
                        : <><Minus className="ml-auto size-4 text-muted-foreground" aria-hidden /><span className="sr-only">{o.name}: não incluso</span></>}
                    </TableCell>
                  ))}
                </TableRow>
              ))}

              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead scope="row" className="text-foreground">Horários</TableHead>
                <TableCell colSpan={colunas}><span className="sr-only">Horários de cada opção</span></TableCell>
              </TableRow>
              {categoria === 'passagem' && <>
                <LinhaHora rotulo="Ida: saída" orcs={orcamentos} valor={(o) => hora(o.schedule.ida_saida)} avisos={(o) => avisosDeHorario(o.schedule).filter((a) => a.campo === 'ida_saida')} />
                <LinhaHora rotulo="Ida: chegada" orcs={orcamentos} valor={(o) => hora(o.schedule.ida_chegada, o.schedule.ida_dia)} avisos={(o) => avisosDeHorario(o.schedule).filter((a) => a.campo === 'ida_chegada')} />
                <LinhaHora rotulo="Volta: saída" orcs={orcamentos} valor={(o) => hora(o.schedule.volta_saida)} avisos={(o) => avisosDeHorario(o.schedule).filter((a) => a.campo === 'volta_saida')} />
                <LinhaHora rotulo="Volta: chegada" orcs={orcamentos} valor={(o) => hora(o.schedule.volta_chegada, o.schedule.volta_dia)} avisos={(o) => avisosDeHorario(o.schedule).filter((a) => a.campo === 'volta_chegada')} />
                <LinhaMedida rotulo="Duração total" orcs={orcamentos} minutos={(o) => duracaoTotal(o.schedule)} texto={formatarDuracao} melhor="menor" rotuloMelhor="Mais curta" />
                <TableRow>
                  <TableHead scope="row" className="font-normal text-foreground">Conexões</TableHead>
                  {orcamentos.map((o) => {
                    const n = o.schedule.conexoes == null ? null : Number(o.schedule.conexoes)
                    const melhor = n != null && n === menorConexoes && conexoesDiferem
                    return <TableCell key={o.id} className="text-right whitespace-normal">{n == null ? <NaoInformado /> : <span className="inline-flex items-center gap-1">{melhor && <Melhor texto="Menos paradas" />}{rotuloConexoes(o.schedule.conexoes)}</span>}</TableCell>
                  })}
                </TableRow>
                <LinhaMedida rotulo="Tempo no destino" orcs={orcamentos} minutos={(o) => tempoNoDestino(o.schedule, viagem.start_date, viagem.end_date)} texto={formatarTempoNoDestino} melhor="maior" rotuloMelhor="Mais tempo" />
                <TableRow>
                  <TableHead scope="row" className="align-top font-normal text-foreground">Compensa pagar mais?</TableHead>
                  {orcamentos.map((o) => {
                    const ref = o.id === maisBaratoRef.id
                    const dif = total(o) - total(maisBaratoRef)
                    const tempo = tempoNoDestino(o.schedule, viagem.start_date, viagem.end_date), tempoRef = tempoNoDestino(maisBaratoRef.schedule, viagem.start_date, viagem.end_date)
                    return <TableCell key={o.id} className="text-right text-sm whitespace-normal">{ref || dif <= 0 ? <span className="text-muted-foreground">Referência</span> : textoCompensa(dif, tempo != null && tempoRef != null ? tempo - tempoRef : null, formatarMoeda)}</TableCell>
                  })}
                </TableRow>
              </>}
              {categoria === 'hospedagem' && <>
                <LinhaHora rotulo="Check-in a partir de" orcs={orcamentos} valor={(o) => hora(o.schedule.checkin)} />
                <LinhaHora rotulo="Check-out até" orcs={orcamentos} valor={(o) => hora(o.schedule.checkout)} />
              </>}
              {categoria === 'pacote' && <>
                <LinhaHora rotulo="Início" orcs={orcamentos} valor={(o) => hora(o.schedule.inicio)} />
                <LinhaHora rotulo="Término" orcs={orcamentos} valor={(o) => hora(o.schedule.fim)} />
              </>}

              <Lista rotulo="Prós" vazio="Sem prós" listas={orcamentos.map((o) => o.pros)} ids={orcamentos} />
              <Lista rotulo="Contras" vazio="Sem contras" listas={orcamentos.map((o) => o.cons)} ids={orcamentos} />
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function Linha({ rotulo, celulas, ids }: { rotulo: string; celulas: React.ReactNode[]; ids: Budget[] }) {
  return (
    <TableRow>
      <TableHead scope="row" className="font-normal text-foreground">{rotulo}</TableHead>
      {celulas.map((cel, i) => <TableCell key={ids[i].id} className="text-right whitespace-normal">{cel}</TableCell>)}
    </TableRow>
  )
}

/** Prós ou contras: lista curta por coluna, só com os itens daquela opção. */
function Lista({ rotulo, listas, ids, vazio }: { rotulo: string; listas: string[][]; ids: Budget[]; vazio: string }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableHead scope="row" className="align-top text-foreground">{rotulo}</TableHead>
      {listas.map((l, i) => (
        <TableCell key={ids[i].id} className="align-top text-right text-sm whitespace-normal">
          {l.length === 0 ? <span className="text-muted-foreground">{vazio}</span> : <ul className="grid gap-1">{l.map((x) => <li key={x}>{x}</li>)}</ul>}
        </TableCell>
      ))}
    </TableRow>
  )
}

const hora = (h?: string, dia?: string) => (h ? `${h}${dia === '1' ? ' (+1 dia)' : ''}` : null)
const NaoInformado = () => <span className="text-muted-foreground">Não informado</span>
const Melhor = ({ texto }: { texto: string }) => <span className="inline-flex items-center gap-1 text-xs font-medium"><Check className="size-3.5" aria-hidden />{texto}</span>

function LinhaHora({ rotulo, orcs, valor, avisos }: { rotulo: string; orcs: Budget[]; valor: (o: Budget) => string | null; avisos?: (o: Budget) => Aviso[] }) {
  return (
    <TableRow>
      <TableHead scope="row" className="font-normal text-foreground">{rotulo}</TableHead>
      {orcs.map((o) => {
        const v = valor(o), av = avisos?.(o) ?? []
        return (
          <TableCell key={o.id} className="text-right whitespace-normal">
            {v ?? <NaoInformado />}
            {av.map((a) => <Badge key={a.campo} variant="outline" className="mt-1 ml-auto flex w-fit gap-1"><Moon aria-hidden />{a.texto}</Badge>)}
          </TableCell>
        )
      })}
    </TableRow>
  )
}

/** Medida em minutos com barra fina cinza proporcional ao maior valor; o melhor ganha texto + ícone. */
function LinhaMedida({ rotulo, orcs, minutos, texto, melhor, rotuloMelhor }: { rotulo: string; orcs: Budget[]; minutos: (o: Budget) => number | null; texto: (m: number) => string; melhor: 'menor' | 'maior'; rotuloMelhor: string }) {
  const valores = orcs.map(minutos)
  const conhecidos = valores.filter((v): v is number => v != null)
  const alvo = conhecidos.length ? (melhor === 'menor' ? Math.min(...conhecidos) : Math.max(...conhecidos)) : null
  const maior = conhecidos.length ? Math.max(...conhecidos) : 0
  const diferem = new Set(conhecidos).size > 1
  return (
    <TableRow>
      <TableHead scope="row" className="font-normal text-foreground">{rotulo}</TableHead>
      {orcs.map((o, i) => {
        const v = valores[i]
        return (
          <TableCell key={o.id} className="text-right align-top whitespace-normal">
            {v == null ? <NaoInformado /> : (
              <>
                <span className="inline-flex items-center gap-1.5">{diferem && v === alvo && <Melhor texto={rotuloMelhor} />}{texto(v)}</span>
                <Barra pct={proporcao(v, maior)} melhor={false} rotulo={`${rotulo} de ${o.name} em relação ao maior`} />
              </>
            )}
          </TableCell>
        )
      })}
    </TableRow>
  )
}
