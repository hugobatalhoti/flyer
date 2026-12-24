// Só no localhost em modo local (nunca no app publicado): http://localhost:5199/?demo cria uma viagem de março com meta.
import { budgets, checklist, contributions, destinations, expenses, goals, itinerary, trips } from './store'

export function criarDemonstracao() {
  if (goals.all().some((g) => g.title === 'Viagem: Florianópolis')) return
  const destino = destinations.all().find((d) => d.place === 'Florianópolis')
  const viagem = trips.insert({
    name: 'Florianópolis', destination_id: destino?.id ?? null, place: 'Florianópolis', country_code: 'BR', latitude: -27.6, longitude: -48.54, coords_ok: true,
    start_date: '2027-03-12', end_date: '2027-03-16', budget: 0, currency: 'BRL', status: 'planejando', approx_total: null, checklist_seeded: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null,
  })
  goals.insert({ kind: 'financeira_viagem', title: 'Viagem: Florianópolis', target_amount: 3600, base_amount: 3600, planned_costs: {}, target_quantity: null, deadline: '2027-03-12', year: null, trip_id: viagem.id, destination_id: null, status: 'ativa', scope: 'casal' })
}

/**
 * http://localhost:5200/?espelho abre com uma cópia dos dados do site, para conferir antes de publicar.
 * A cópia fica em espelho.local/ (fora do git). Só entra num navegador ainda sem viagens; nada volta para o site.
 */
export async function carregarEspelho() {
  const arquivo = Object.values(import.meta.glob('./espelho.local/dados.json', { import: 'default' }))[0]
  if (!arquivo || trips.all().length > 0) return
  const dados = (await arquivo()) as Record<string, { id: string }[]>
  for (const x of destinations.all()) destinations.remove(x.id)
  const tabelas = { destinations, trips, expenses, budgets, checklist_items: checklist, itinerary_items: itinerary, goals, goal_contributions: contributions }
  for (const [nome, tabela] of Object.entries(tabelas)) for (const { id, ...linha } of dados[nome] ?? []) tabela.inserirComId(id, linha as never)
}
