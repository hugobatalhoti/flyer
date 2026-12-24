import type { DiaGuia, ItemGuia } from './catalogos/guias'
import { haversineKm } from './roteiro'

/** Ponto turístico vindo do Wikidata (`fama`: em quantas Wikipédias aparece). */
export type Ponto = { nome: string; lat: number; lng: number; fama: number; tipos: string[] }

type Tipo = { dur: number; custo: number }
const rua: Tipo = { dur: 60, custo: 0 }, visita: Tipo = { dur: 75, custo: 20 }, museu: Tipo = { dur: 120, custo: 40 }, natureza: Tipo = { dur: 180, custo: 0 }
/** Só entram tipos de lugar que se visita; estádios, aeroportos, cidades e eventos ficam fora. */
const TIPOS: Record<string, Tipo> = {
  Q570116: visita, Q33506: museu, Q207694: museu, Q17431399: museu, Q4989906: rua, Q174782: rua, Q170980: rua, Q39715: visita, Q483453: rua, Q132911: visita, Q12518: visita, Q81917: visita,
  Q22698: { dur: 120, custo: 0 }, Q167346: { dur: 120, custo: 20 }, Q46169: natureza, Q40080: natureza, Q34038: { dur: 240, custo: 100 }, Q23397: natureza, Q8502: natureza, Q54050: { dur: 120, custo: 0 }, Q23442: natureza,
  Q16970: rua, Q120560: rua, Q1088552: rua, Q56242215: rua, Q2977: rua, Q317557: rua, Q163687: rua, Q32815: rua, Q44539: visita, Q44613: visita,
  Q16560: museu, Q53536964: museu, Q23413: museu, Q1785071: visita, Q57831: visita, Q20097897: visita, Q1220959: rua, Q153562: visita, Q24354: visita, Q39614: rua,
  Q43501: { dur: 180, custo: 100 }, Q2281788: { dur: 150, custo: 100 }, Q194195: { dur: 300, custo: 200 }, Q330284: rua, Q839954: museu, Q676050: { dur: 150, custo: 0 }, Q123705: { dur: 120, custo: 0 }, Q48907157: { dur: 150, custo: 0 },
  Q12280: rua, Q12570: rua, Q15911738: { dur: 180, custo: 80 },
}
const tipoDe = (p: Ponto) => p.tipos.map((t) => TIPOS[t]).filter(Boolean).sort((a, b) => b.dur - a.dur)[0]

/** Os lugares mais conhecidos, três por dia, agrupados por proximidade. Natureza e passeios longos ocupam mais do dia. */
export function diasDosPontos(pontos: Ponto[], maximo = 12): DiaGuia[] {
  const vistos = new Set<string>()
  const lista = pontos.filter((p) => !/^Q\d+$/.test(p.nome) && tipoDe(p) && !vistos.has(p.nome) && vistos.add(p.nome)).sort((a, b) => b.fama - a.fama).slice(0, maximo)
  const dias: DiaGuia[] = []
  while (lista.length) {
    const doDia = [lista.shift()!]
    let ocupado = tipoDe(doDia[0]).dur
    while (doDia.length < 3 && lista.length) {
      const ultimo = doDia.at(-1)!
      const prox = [...lista].sort((a, b) => haversineKm(ultimo, a) - haversineKm(ultimo, b))[0]
      const dur = tipoDe(prox).dur
      if (ocupado + dur > 360 || haversineKm(ultimo, prox) > 15) break
      lista.splice(lista.indexOf(prox), 1)
      doDia.push(prox); ocupado += dur
    }
    let agora = 9 * 60 + 30
    const itens: ItemGuia[] = doDia.map((p) => {
      const { dur, custo } = tipoDe(p)
      if (agora > 11 * 60 + 30 && agora < 14 * 60) agora = 14 * 60 // pausa para o almoço
      const hora = `${String(Math.floor(agora / 60)).padStart(2, '0')}:${String(agora % 60).padStart(2, '0')}`
      agora = Math.ceil((agora + dur + 45) / 15) * 15
      return { hora, titulo: p.nome, lugar: p.nome, lat: p.lat, lng: p.lng, dur, custo }
    })
    dias.push({ titulo: doDia[0].nome, itens })
  }
  return dias.slice(0, 5)
}
