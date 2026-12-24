import { aplicarDiferenca, custosDoRoteiro } from '../custosDoRoteiro'
import { countTripDays } from '../datas'
import { hospedagemDaViagem } from '../roteiro'
import { budgets, goals, itinerary, trips } from './store'

/** Faz uma mudança no roteiro e acerta a meta da viagem. Devolve quanto a viagem ficou mais cara (+) ou mais barata (−). */
export function mudarRoteiro(tripId: string, mudanca: () => void): number {
  const ler = () => {
    const t = trips.all().find((x) => x.id === tripId)
    if (!t) return null
    const passagem = budgets.all().find((b) => b.trip_id === tripId && b.category === 'passagem' && b.chosen)
    const ponto = hospedagemDaViagem(t).ponto ?? (t.latitude != null && t.longitude != null ? { lat: t.latitude, lng: t.longitude } : null)
    return custosDoRoteiro(itinerary.all().filter((i) => i.trip_id === tripId), ponto, !!passagem?.kind.startsWith('Carro'))
  }
  const antes = ler()
  mudanca()
  const depois = ler(), t = trips.all().find((x) => x.id === tripId)
  const meta = goals.all().find((g) => g.kind === 'financeira_viagem' && g.trip_id === tripId && g.status === 'ativa')
  if (!antes || !depois || !t || !meta || meta.target_amount == null) return 0
  const { custos, diferenca } = aplicarDiferenca(meta.planned_costs ?? {}, antes, depois, countTripDays(t.start_date, t.end_date).dias)
  if (diferenca === 0) return 0
  goals.update(meta.id, { planned_costs: custos, target_amount: Math.max(0, Math.round((meta.target_amount + diferenca) * 100) / 100) })
  return diferenca
}
