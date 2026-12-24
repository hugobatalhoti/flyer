/** Regras do vigia de passagens (scripts/vigiar-passagens.mjs). Sem imports: o Node roda este arquivo direto. Preços por pessoa. */
type Voo = { price?: number; total_duration?: number; flights?: { airline?: string; extensions?: string[] }[]; layovers?: { duration?: number }[]; extensions?: string[]; departure_token?: string; booking_token?: string }
export type RespostaVoos = {
  best_flights?: Voo[]; other_flights?: Voo[]
  price_insights?: { typical_price_range?: number[]; price_history?: number[][] }
}
export type RespostaCompra = { booking_options?: { separate_tickets?: boolean; together?: { price?: number } }[] }
export type Leitura = { preco: number; companhia: string; escalas: number | null; normal: number | null; token: string | null }

export const MAX_ESCALAS = 2
export const MAX_ESPERA = 5 * 60 // minutos parado em cada conexão
const SEPARADAS = /self.?transfer|separate ticket|auto.?transfer|(bilhetes|passagens) separad/i
const mediana = (v: number[]) => { const o = [...v].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2 }

/** Voo que vale a pena: poucas escalas, sem espera longa e sem autotransferência indicada. */
export function vooBom(v: Voo, maxEscalas: number | null = null): boolean {
  const escalas = (v.flights?.length ?? 1) - 1, esperas = (v.layovers ?? []).map((l) => l.duration ?? 0)
  if (!((v.price ?? 0) > 0) || escalas > Math.min(maxEscalas ?? MAX_ESCALAS, MAX_ESCALAS)) return false
  if (esperas.some((m) => m > MAX_ESPERA)) return false
  if (v.total_duration && esperas.reduce((a, b) => a + b, 0) > v.total_duration / 2) return false
  return ![...(v.extensions ?? []), ...(v.flights ?? []).flatMap((f) => f.extensions ?? [])].some((t) => SEPARADAS.test(t))
}

/** O mais barato entre os voos bons. Os "principais voos" vêm primeiro: a outra lista costuma ter as passagens com autotransferência. */
export function melhorVoo(r: RespostaVoos, maxEscalas: number | null = null): Voo | null {
  for (const lista of [r.best_flights, r.other_flights]) {
    const bons = (lista ?? []).filter((v) => vooBom(v, maxEscalas)).sort((a, b) => a.price! - b.price!)
    if (bons.length) return bons[0]
  }
  return null
}

export function lerResposta(r: RespostaVoos, maxEscalas: number | null = null): Leitura | null {
  const v = melhorVoo(r, maxEscalas)
  if (!v) return null
  const faixa = r.price_insights?.typical_price_range ?? []
  const antes = (r.price_insights?.price_history ?? []).map((x) => x[1]).filter((p) => p > 0)
  return {
    preco: v.price!, companhia: v.flights?.[0]?.airline ?? '', escalas: v.flights?.length ? v.flights.length - 1 : null,
    normal: faixa.length === 2 ? (faixa[0] + faixa[1]) / 2 : antes.length >= 10 ? mediana(antes) : null, token: v.departure_token ?? null,
  }
}

/** Na compra: true = é uma passagem só; false = só há bilhetes separados (autotransferência); null = a busca não informou. */
export function bilheteUnico(r: RespostaCompra): boolean | null {
  const o = r.booking_options ?? []
  return o.length ? o.some((x) => !x.separate_tickets && x.together) : null
}

/** 0 → "voo direto". Vazio quando a busca não informa. */
export const textoEscalas = (n: number | null) => (n == null ? '' : n === 0 ? 'voo direto' : n === 1 ? '1 escala' : `${n} escalas`)
/** Filtro de escalas no formato da SerpApi: 1 = só direto, 2 = até uma, 3 = até duas. */
export const filtroDeEscalas = (max: number | null | undefined) => String(Math.min(max ?? MAX_ESCALAS, MAX_ESCALAS) + 1)

export const DESCONTO = 0.15 // só avisa a partir de 15% abaixo do normal
export const MIN_REGISTROS = 7
/** Preço normal: o que o próprio app viu nos últimos dias; na primeira semana, o que o Google Voos informa para a rota. */
export const precoNormal = (registrados: number[], doGoogle: number | null = null) => (registrados.length >= MIN_REGISTROS ? mediana(registrados) : doGoogle)

/** Por que avisar, ou null (o comum). */
export function motivoDoAviso(preco: number, normal: number | null, alvo: number): 'meta' | 'abaixo' | null {
  if (alvo > 0 && preco <= alvo) return 'meta'
  return normal != null && preco <= normal * (1 - DESCONTO) ? 'abaixo' : null
}

export const chaveDoAviso = (alertaId: string, preco: number, hoje: string) => `passagem:${alertaId}:${hoje}:${Math.round(preco)}`
/** Depois de um aviso, só repete se cair mais 8% ou se passarem 30 dias. `chaves`: avisos já enviados. */
export function podeAvisar(chaves: string[], alertaId: string, preco: number, hoje: string): boolean {
  const ultimo = chaves.map((c) => c.split(':')).filter((c) => c[0] === 'passagem' && c[1] === alertaId).sort((a, b) => a[2].localeCompare(b[2])).at(-1)
  return !ultimo || preco <= Number(ultimo[3]) * 0.92 || Date.parse(hoje) - Date.parse(ultimo[2]) >= 30 * DIA
}

const DIA = 86_400_000
const mover = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10)
export type Busca<T> = { alerta: T; ida: string; volta: string; dasDatas: boolean }
type Registro = { watch_id: string; observed_on: string; departure_on?: string | null }
/** Plano grátis: 250 buscas por mês. 6 por dia, mais 2 para conferir uma promoção antes de avisar = 248 em 31 dias. */
export const BUSCAS_POR_DIA = 6

/**
 * Buscas de hoje: primeiro as datas de cada alerta; o que sobrar do limite vai para os dias próximos
 * (até 3 antes ou depois, com a mesma duração), começando pelos consultados há mais tempo.
 */
export function planejarBuscas<T extends { id: string; window_start: string; window_end: string }>(alertas: T[], registros: Registro[], hoje: string, limite = BUSCAS_POR_DIA): Busca<T>[] {
  const ultima: Record<string, string> = {}
  for (const r of registros) { const k = r.watch_id + (r.departure_on ?? ''); if (r.observed_on > (ultima[k] ?? '')) ultima[k] = r.observed_on }
  const proprias = escolherAlertas(alertas, ultima, hoje, limite).map((alerta) => ({ alerta, ida: alerta.window_start, volta: alerta.window_end, dasDatas: true }))
  const perto = [-1, 1, -2, 2, -3, 3].flatMap((n) => alertas.map((alerta) => ({ alerta, ida: mover(alerta.window_start, n), volta: mover(alerta.window_end, n), dasDatas: false })))
    .filter((b) => b.alerta.window_start > hoje && b.ida > hoje && (ultima[b.alerta.id + b.ida] ?? '') < hoje)
    .sort((x, y) => (ultima[x.alerta.id + x.ida] ?? '').localeCompare(ultima[y.alerta.id + y.ida] ?? ''))
  return [...proprias, ...perto].slice(0, limite)
}

/** Alertas a consultar hoje: viagens futuras, os há mais tempo sem consulta primeiro, sem estourar o plano grátis. */
export function escolherAlertas<T extends { id: string; window_start: string }>(alertas: T[], ultimaConsulta: Record<string, string>, hoje: string, limite = BUSCAS_POR_DIA): T[] {
  return alertas.filter((a) => a.window_start > hoje && (ultimaConsulta[a.id] ?? '') < hoje).sort((a, b) => (ultimaConsulta[a.id] ?? '').localeCompare(ultimaConsulta[b.id] ?? '')).slice(0, limite)
}
