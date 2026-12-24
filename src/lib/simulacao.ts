import type { DiaGuia, Guia, ItemGuia, Trecho } from './catalogos/guias'
import { countTripDays, lerData, somarDias } from './datas'
import { combustivel, corridasDeChegadaEVolta, custoDoDia } from './deslocamento'
import type { Ponto } from './roteiro'
import type { CustosPrevistos } from './types'

/**
 * Simulação de viagem: compara ir de carro, ônibus e avião, monta o roteiro dia a dia e soma a média de gastos do casal.
 * São valores de referência para planejar quanto guardar, NÃO cotação. Funções puras: a tela e o "criar viagem" usam as mesmas.
 */
export const ORIGEM = { nome: 'Maringá, PR', slug: 'maringa-pr', aeroporto: 'MGF', latitude: -23.42, longitude: -51.94 }

export type Meio = 'carro' | 'onibus' | 'aviao'
export type Padrao = 'simples' | 'intermediario' | 'superior'
export type Ritmo = 'essencial' | 'completo' | 'folga'
export const rotuloMeio: Record<Meio, string> = { carro: 'Carro', onibus: 'Ônibus', aviao: 'Avião' }
export const tituloMeio: Record<Meio, string> = { carro: 'De carro', onibus: 'De ônibus', aviao: 'De avião' }
export const rotuloPadrao: Record<Padrao, string> = { simples: 'Pousada simples ou apartamento', intermediario: 'Hotel ou pousada bem avaliada', superior: 'Hotel superior' }

export type Alvo = { latitude: number; longitude: number; country_code: string }
export type Rota = { km: number; min: number }

export function distanciaKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = (g: number) => (g * Math.PI) / 180
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(h)))
}

const EUROPA = ['PT', 'ES', 'FR', 'IT', 'DE', 'GB', 'NL', 'GR', 'CH', 'HR', 'IS', 'IE', 'AT', 'BE', 'CZ']
const FATOR_DIARIA: Record<string, number> = { BR: 1, AR: 1, BO: 0.8, PE: 1, CO: 1, PY: 0.9, EC: 1, CL: 1.3, UY: 1.3, MX: 1.3, TR: 1.3, MA: 1.2, EG: 1.1, TH: 1.1, ZA: 1.3, US: 2.6, CA: 2.4, JP: 2, AU: 2.3, NZ: 2.3, AE: 2.2 }
/** Países aonde dá para ir por terra. */
const POR_TERRA = ['BR', 'AR', 'PY', 'UY', 'CL', 'BO', 'PE']
/** Acima disso (só de ida) o carro sai da comparação; o ônibus ainda entra até LIMITE_ESTRADA_KM. */
const LIMITE_CARRO_MIN = 16 * 60
const LIMITE_ESTRADA_KM = 3500
const HORAS_AO_VOLANTE = 720 // minutos por dia, no máximo, com dois motoristas

const dez = (n: number) => Math.round(n / 10) * 10
const fator = (pais: string) => FATOR_DIARIA[pais] ?? (EUROPA.includes(pais) ? 2.5 : 1.5)

export type Transporte = Trecho & {
  km?: number
  /** Ida e volta: por pessoa no ônibus e no avião; o carro inteiro no carro. */
  referencia: number
}
export type Base = {
  km: number
  centro: Ponto // sem hospedagem escolhida, os trajetos saem do centro
  meios: Partial<Record<Meio, Transporte>>
  diaria: Record<Padrao, number>
  comida: number // por pessoa, por dia
  dias: DiaGuia[]
  ordemFixa: boolean
  noites?: number // sugestão do casal
  /** Minutos de estrada por trecho quando o carro ficou de fora por ser longe demais. */
  carroLonge?: number
}

/** Junta o que foi pesquisado (guia) com estimativas por distância para o que faltar. */
export function montarBase(alvo: Alvo, guia?: Partial<Guia>, rota?: Rota): Base {
  const km = distanciaKm(ORIGEM, alvo)
  const pais = alvo.country_code
  const estrada: Rota = guia?.carro ? { km: guia.carro.km, min: guia.carro.min } : rota ?? { km: Math.round(km * 1.3), min: Math.round((km * 1.3) / 80 * 60) }
  const porTerra = POR_TERRA.includes(pais) && estrada.km <= LIMITE_ESTRADA_KM
  const meios: Base['meios'] = {}
  if (porTerra) {
    const gasto = combustivel(estrada.km)
    if (estrada.min <= LIMITE_CARRO_MIN) meios.carro = { ...estrada, nota: guia?.carro?.nota, de: gasto, ate: gasto, referencia: Math.ceil((gasto * 2) / 10) * 10 }
    const o = guia?.onibus ?? { min: Math.round((estrada.km / 62) * 60), de: dez(Math.max(40, estrada.km * 0.32)), ate: dez(Math.max(60, estrada.km * 0.55)) }
    meios.onibus = { ...o, referencia: dez(o.de + o.ate) }
  }
  if (guia?.aviao || km >= 300 || !porTerra) {
    const meia = 300 + km * (pais === 'BR' ? 0.35 : 0.33)
    const a = guia?.aviao ?? { min: Math.round(300 + (km / 800) * 60), de: dez(meia), ate: dez(meia * 2.2) }
    meios.aviao = { ...a, referencia: dez(a.de * 2) } // comprando com antecedência, perto do piso da faixa
  }
  const f = fator(pais)
  return {
    km, centro: { lat: alvo.latitude, lng: alvo.longitude }, meios, noites: guia?.noites, carroLonge: porTerra && !meios.carro ? estrada.min : undefined, ordemFixa: !!guia?.ordemFixa, dias: guia?.dias ?? [],
    diaria: guia?.diaria ?? { simples: dez(170 * f), intermediario: dez(280 * f), superior: dez(500 * f) },
    comida: guia?.comida ?? dez(110 * Math.min(f, 2)),
  }
}

// ---------- Dias de passeio ----------
const mesDe = (iso: string) => Number(iso.slice(5, 7))
export const diasDaEpoca = (dias: DiaGuia[], ida: string) => dias.filter((d) => !d.meses || d.meses.includes(mesDe(ida)))
/** Noites para ver tudo com calma: um dia por tema, mais a chegada e a volta. */
export const noitesParaTudo = (base: Base, ida: string) => (base.dias.length ? diasDaEpoca(base.dias, ida).length + 1 : base.km < 300 ? 2 : base.km < 900 ? 3 : base.km < 2000 ? 4 : base.km < 5000 ? 6 : 9)
/** Viagens curtas: a sugestão do casal ou, sem ela, 2 a 5 noites conforme a distância. */
export function noitesDoRitmo(base: Base, ida: string, ritmo: Ritmo) {
  const ideal = base.noites ?? Math.min(noitesParaTudo(base, ida), base.km < 900 ? 2 : base.km < 3000 ? 3 : 5)
  return ritmo === 'completo' ? ideal : ritmo === 'folga' ? ideal + 1 : Math.max(1, ideal - 1)
}

/** Escolhe quais dias cabem e em que data cai cada um, evitando o dia em que a atração fecha. */
export function distribuirDias(dias: DiaGuia[], datas: string[], ordemFixa: boolean): { data: string; dia: DiaGuia | null }[] {
  const peso = (d: DiaGuia) => d.prioridade ?? dias.indexOf(d)
  const cabem = new Set([...dias].sort((a, b) => peso(a) - peso(b)).slice(0, datas.length))
  const resto = dias.filter((d) => cabem.has(d))
  return datas.map((data) => {
    if (ordemFixa) return { data, dia: resto.shift() ?? null }
    const semana = lerData(data).getDay()
    const aberto = (d: DiaGuia) => !d.itens.some((x) => x.fecha?.includes(semana))
    const escolhido = resto.find((d) => d.melhorDia === semana) ?? resto.find((d) => aberto(d) && d.melhorDia == null) ?? resto.find(aberto) ?? resto[0]
    if (escolhido) resto.splice(resto.indexOf(escolhido), 1)
    return { data, dia: escolhido ?? null }
  })
}

// ---------- Escolhas e plano ----------
export type Escolha = {
  meio: Meio
  padrao: Padrao
  noites: number
  diaria: number
  passagem: number // como em Transporte.referencia
  comida: number // casal, por dia
  passeios: number | null // casal; null = soma do roteiro
  tirados?: string[] // títulos que o casal tirou do roteiro
}
export type ItemPlano = { dia: string; hora: string; titulo: string; lugar: string; lat: number | null; lng: number | null; dur: number | null; custo: number; nota: string; refeicao?: boolean; incluso?: boolean }
/** `km` e `local`: quanto rodam no dia e quanto isso custa ao casal (gasolina ou Uber). */
export type DiaPlano = { data: string; titulo: string; itens: ItemPlano[]; km: number; local: number }
export type Plano = {
  inicio: string; fim: string // porta a porta
  checkin: string; checkout: string
  dias: DiaPlano[]
  deFora: string[]
  noitesNaEstrada: number // ida e volta somadas
  custos: { transporte: number; hospedagem: number; comida: number; local: number; passeios: number; total: number; porPessoa: number }
  meta: { antes: number; naViagem: CustosPrevistos }
}

const hhmm = (min: number) => { const m = ((min % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
const emMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
const meiaHora = (min: number) => Math.ceil(min / 30) * 30
export const textoTempo = (min: number) => { const h = Math.floor(min / 60), m = min % 60; return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h` }

/** Volta às 14h, ou mais cedo quando isso faz chegar em casa no mesmo dia, até as 22h. */
const voltaDeAviao = (min: number) => (min <= 14 * 60 ? Math.min(14, Math.floor(22 - min / 60)) : 14)
/** Saída e chegada estimadas de um trecho. De carro, no máximo 12 horas de estrada por dia. */
export function viagemDoTrecho(meio: Meio, min: number, volta: boolean) {
  const dia = min < 480
  const saida = 60 * (meio === 'carro' ? (volta ? (min <= 360 ? 14 : 9) : 7) : meio === 'aviao' ? (volta ? voltaDeAviao(min) : 8) : dia ? (volta ? 14 : 7) : volta ? 19 : 20)
  if (meio === 'carro') {
    const dormidas = Math.max(0, Math.ceil(min / HORAS_AO_VOLANTE) - 1)
    const ultimo = min - dormidas * HORAS_AO_VOLANTE
    return { saida, dias: dormidas, chegada: meiaHora((dormidas ? 8 * 60 : saida) + ultimo * 1.1), dormidas }
  }
  const total = meiaHora(saida + min)
  return { saida, dias: Math.floor(total / 1440), chegada: total % 1440, dormidas: 0 }
}

const livre = (dia: string, hora: string, titulo: string, nota = '', dur: number | null = null): ItemPlano => ({ dia, hora, titulo, lugar: '', lat: null, lng: null, dur, custo: 0, nota })
const doGuia = (dia: string, x: ItemGuia): ItemPlano => ({ dia, hora: x.hora, titulo: x.titulo, lugar: x.lugar, lat: x.lat, lng: x.lng, dur: x.dur, custo: x.custo, nota: x.nota ?? '', refeicao: x.refeicao, incluso: x.incluso })

export function montarPlano(base: Base, e: Escolha, ida: string, destino: string): Plano {
  const t = base.meios[e.meio]!
  const noites = Math.max(1, e.noites)
  const vai = viagemDoTrecho(e.meio, t.min, false), volta = viagemDoTrecho(e.meio, t.min, true)
  const checkin = somarDias(ida, vai.dias), checkout = somarDias(checkin, noites), fim = somarDias(checkout, volta.dias)
  const como = rotuloMeio[e.meio].toLowerCase()

  const dias = new Map<string, DiaPlano>()
  const dia = (data: string, titulo: string) => { const d = dias.get(data) ?? { data, titulo, itens: [], km: 0, local: 0 }; dias.set(data, d); return d }
  dia(ida, vai.dias ? 'Ida' : `Chegada a ${destino}`).itens.push(livre(ida, hhmm(vai.saida), `Saída de Maringá, de ${como}`, `Cerca de ${textoTempo(t.min)} de viagem. Horário estimado: ajustem quando comprarem.`))
  for (let n = 1; n < vai.dias; n++) dia(somarDias(ida, n), 'Na estrada').itens.push(livre(somarDias(ida, n), '08:00', 'Seguir viagem'))
  const chegada = dia(checkin, `Chegada a ${destino}`)
  chegada.itens.push(livre(checkin, hhmm(vai.chegada), `Chegada a ${destino}`))
  const entrada = Math.min(vai.chegada + 60, 23 * 60 + 30)
  chegada.itens.push(livre(checkin, hhmm(entrada), entrada < 14 * 60 ? 'Deixar as malas na hospedagem' : 'Check-in na hospedagem'))

  const doMes = diasDaEpoca(base.dias, checkin)
  const cheios = Array.from({ length: noites - 1 }, (_, n) => somarDias(checkin, n + 1))
  const usados = new Set<ItemGuia>()
  for (const { data, dia: g } of distribuirDias(doMes, cheios, base.ordemFixa)) {
    g?.itens.forEach((x) => usados.add(x))
    const d = dia(data, g?.titulo ?? 'Dia livre')
    d.itens.push(...(g ? g.itens.map((x) => doGuia(data, x)) : [livre(data, '10:00', 'Dia livre', 'Para descansar ou voltar ao lugar de que mais gostaram.', 240)]))
  }
  /** Tarde da chegada e manhã da volta: o que couber de um tema que ficou sem dia inteiro. */
  const meioPeriodo = (data: string, de: number, ate: number) => {
    if (base.ordemFixa) return []
    const semana = lerData(data).getDay()
    let melhor: ItemGuia[] = []
    for (const d of doMes) {
      const cabe = d.itens.filter((x) => !usados.has(x) && emMinutos(x.hora) >= de && emMinutos(x.hora) + x.dur <= ate && !x.fecha?.includes(semana))
      if (cabe.length > melhor.length) melhor = cabe
    }
    melhor.forEach((x) => usados.add(x))
    return melhor.map((x) => doGuia(data, x))
  }
  const naChegada = meioPeriodo(checkin, Math.max(vai.chegada + 90, 14 * 60), 21 * 60)
  chegada.itens.push(...naChegada)
  if (entrada < 14 * 60 && naChegada.length === 0) chegada.itens.push(livre(checkin, '15:00', 'Check-in e tarde livre pelos arredores', 'Sem passeio marcado, para descansar da viagem.', 180))
  if (entrada < 20 * 60 && !naChegada.some((x) => emMinutos(x.hora) + (x.dur ?? 0) > 20 * 60)) chegada.itens.push({ ...livre(checkin, '20:00', 'Jantar perto da hospedagem', '', 90), refeicao: true })
  const naVolta = meioPeriodo(checkout, 9 * 60 + 15, volta.saida - 60)
  const ultimo = dia(checkout, naVolta.length ? 'Últimos passeios e volta' : 'Volta')
  ultimo.itens.push(livre(checkout, hhmm(naVolta.length ? 8 * 60 + 30 : Math.min(10 * 60, volta.saida - 60)), 'Café da manhã e check-out', naVolta.length ? 'Deixem as malas na recepção ou no carro.' : ''), ...naVolta)
  ultimo.itens.push(livre(checkout, hhmm(volta.saida), `Saída para Maringá, de ${como}`, `Chegada prevista às ${hhmm(volta.chegada)}${volta.dias ? ` do dia ${fim.slice(8)}/${fim.slice(5, 7)}` : ''}.`))
  for (let n = 1; n <= volta.dias; n++) dia(somarDias(checkout, n), 'Volta para casa').itens.push(livre(somarDias(checkout, n), n === volta.dias ? hhmm(volta.chegada) : '08:00', n === volta.dias ? 'Chegada a Maringá' : 'Seguir viagem'))

  const deCarro = e.meio === 'carro'
  // uma refeição marcada vale 40% da comida do dia de cada pessoa
  const refeicao = Math.round(e.comida * 0.2)
  const tirados = new Set(e.tirados)
  let semRefeicao = 0
  const lista = [...dias.values()].sort((x, y) => x.data.localeCompare(y.data)).map((d) => {
    const itens = d.itens.map((x) => (x.refeicao ? { ...x, custo: refeicao } : x)).filter((x) => { const sai = tirados.has(x.titulo); if (sai && x.refeicao) semRefeicao += refeicao * 2; return !sai })
    const { km, valor } = custoDoDia(itens.map((x) => ({ ponto: x.lat != null && x.lng != null ? { lat: x.lat, lng: x.lng } : null, incluso: x.incluso })), base.centro, deCarro)
    return { ...d, itens, km, local: valor }
  })
  const total = countTripDays(ida, fim).dias
  const noitesNaEstrada = vai.dormidas + volta.dormidas
  const transporte = deCarro ? e.passagem : e.passagem * 2
  const hospedagem = noites * e.diaria + noitesNaEstrada * Math.min(base.diaria.simples, e.diaria)
  const passeios = e.passeios ?? lista.flatMap((d) => d.itens).reduce((s, x) => s + (x.refeicao ? 0 : x.custo), 0) * 2
  // por dia, em reais inteiros e para cima: é assim que a meta guarda esses dois gastos
  const comidaDia = Math.ceil((e.comida * total - semRefeicao) / total), localDia = Math.ceil((lista.reduce((s, d) => s + d.local, 0) + corridasDeChegadaEVolta(deCarro)) / total)
  const comida = comidaDia * total, local = localDia * total
  const soma = transporte + hospedagem + comida + local + passeios
  return {
    inicio: ida, fim, checkin, checkout, dias: lista, noitesNaEstrada,
    deFora: doMes.flatMap((d) => d.itens).filter((x) => !usados.has(x)).map((x) => x.titulo),
    custos: { transporte, hospedagem, comida, local, passeios, total: soma, porPessoa: soma / 2 },
    meta: { antes: transporte + hospedagem, naViagem: { alimentacao: comidaDia, transporte: localDia, passeios } },
  }
}

export type Opcao = { id: string; escolha: Escolha; plano: Plano; motivo: string }

export const escolhaPadrao = (base: Base, meio: Meio, padrao: Padrao, noites: number): Escolha => ({ meio, padrao, noites, diaria: base.diaria[padrao], passagem: base.meios[meio]!.referencia, comida: base.comida * 2, passeios: null })

const VALOR_DA_HORA = 60 // quanto vale, para o casal, uma hora a menos de viagem (só para ordenar)

/** Três opções, a primeira é a recomendada: a melhor combinação de preço e tempo de viagem. */
export function simular(base: Base, ida: string, destino: string, ritmo: Ritmo = 'completo'): Opcao[] {
  const noites = noitesDoRitmo(base, ida, ritmo)
  const meios = Object.keys(base.meios) as Meio[]
  const nova = (meio: Meio, padrao: Padrao) => { const escolha = escolhaPadrao(base, meio, padrao, noites); return { id: `${meio}-${padrao}`, escolha, plano: montarPlano(base, escolha, ida, destino), motivo: '' } }
  const nota = (o: Opcao) => o.plano.custos.total + (base.meios[o.escolha.meio]!.min / 30) * VALOR_DA_HORA
  const opcoes: Opcao[] = meios.map((m) => nova(m, 'intermediario')).sort((a, b) => nota(a) - nota(b))
  for (const p of ['simples', 'superior'] as const) if (opcoes.length < 3) opcoes.push(nova(opcoes[0].escolha.meio, p))

  const barata = Math.min(...opcoes.map((o) => o.plano.custos.total)), rapida = Math.min(...meios.map((m) => base.meios[m]!.min))
  const comparar = (o: Opcao, melhor: Opcao) => {
    const reais = Math.round((o.plano.custos.total - melhor.plano.custos.total) / 10) * 10, min = base.meios[o.escolha.meio]!.min - base.meios[melhor.escolha.meio]!.min
    const preco = `R$ ${Math.abs(reais).toLocaleString('pt-BR')} a ${reais >= 0 ? 'mais' : 'menos'} para o casal`
    return `${preco}${Math.abs(min) < 15 ? ', com o mesmo tempo de viagem' : ` e ${textoTempo(Math.abs(min))} a ${min > 0 ? 'mais' : 'menos'} por trecho`} que a recomendada.`
  }
  return opcoes.map((o, n) => {
    const min = base.meios[o.escolha.meio]!.min
    const motivo = meios.length < 3 && o.escolha.padrao !== 'intermediario' ? (o.escolha.padrao === 'simples' ? 'Mesmo transporte, com hospedagem mais em conta.' : 'Mesmo transporte, com mais conforto na hospedagem.')
      : meios.length === 1 ? 'O caminho possível até lá, com boa hospedagem.'
      : o.plano.custos.total === barata && min === rapida ? 'A mais barata e também a mais rápida.'
      : n === 0 && o.plano.custos.total === barata ? 'A mais barata, com um tempo de viagem razoável.'
      : n === 0 && min === rapida ? 'Custa mais, mas poupa muitas horas de viagem.'
      : n === 0 ? 'O melhor equilíbrio entre preço e tempo de viagem.'
      : o.plano.custos.total === barata ? 'A mais barata, em troca de mais tempo de viagem.'
      : min === rapida && min < base.meios[opcoes[0].escolha.meio]!.min ? 'A mais rápida, por um preço maior.'
      : comparar(o, opcoes[0])
    return { ...o, motivo }
  })
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
/** Primeiro mês citado na época ideal que o casal escreveu no destino. */
export function mesDaEpoca(texto: string): number | undefined {
  const achados = MESES.map((m, n) => ({ n: n + 1, em: texto.toLowerCase().indexOf(m) })).filter((x) => x.em >= 0).sort((a, b) => a.em - b.em)
  return achados[0]?.n
}

/** Dia 10 do mês sugerido, com pelo menos 60 dias para guardar dinheiro. */
export function idaSugerida(hoje: string, mes?: number): string {
  const limite = somarDias(hoje, 60)
  if (!mes) return limite
  const ano = Number(hoje.slice(0, 4)), data = (a: number) => `${a}-${String(mes).padStart(2, '0')}-10`
  return data(ano) >= limite ? data(ano) : data(ano + 1) >= limite ? data(ano + 1) : data(ano + 2)
}
