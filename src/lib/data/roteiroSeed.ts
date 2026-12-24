import { lerData } from '../datas'
import { itensParaSemear, ehCuritiba, FIM, INICIO, situacaoDoPeriodo } from '../roteiroCuritiba'
import { itinerary, notifications, trips } from './store'

const br = (iso: string) => lerData(iso).toLocaleDateString('pt-BR')
let ultimo = ''

/**
 * Viagem a Curitiba: confere o período e cria os itens do roteiro uma única vez (seed_key evita duplicar; nada é apagado).
 * - 26 a 29/03/2027: cria os itens nos dias.
 * - 29 a 29/03/2027 (efeito do bug do seletor): corrige para 26 a 29 e avisa os dois (o valor anterior fica no aviso).
 * - qualquer outra data: não altera; os itens vão para "Ideias (sem dia)".
 */
export function semearRoteiroCuritiba() {
  const t = trips.all().find(ehCuritiba)
  if (!t || itinerary.all().some((i) => i.trip_id === t.id && i.seed_key?.startsWith('sim:'))) return
  const chave = `${t.id}|${t.start_date}|${t.end_date}|${itinerary.all().filter((i) => i.trip_id === t.id && i.seed_key).length}`
  if (chave === ultimo) return
  ultimo = chave
  let situacao = situacaoDoPeriodo(t)
  if (situacao === 'corrigir') {
    trips.update(t.id, { start_date: INICIO, end_date: FIM })
    for (const p of ['hugo', 'cecilia'] as const) notifications.insert({ from_person: null, to_person: p, kind: 'sistema', title: 'Datas de Curitiba corrigidas', message: `O período estava ${br(t.start_date)} a ${br(t.end_date)} e passou para ${br(INICIO)} a ${br(FIM)}.`, link: `/viagens/${t.id}`, read_at: null, milestone_key: null })
    situacao = 'ok'
  }
  for (const novo of itensParaSemear(t.id, situacao, itinerary.all())) itinerary.insert(novo)
}
