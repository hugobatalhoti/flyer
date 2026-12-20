import { buscarLugar } from '../geo'
import { popularPlaces } from '@/data/popularPlaces'
import { carregarPaises, coordenadasDoPais, coordenadasValidas, pontoNoPais, type PaisGeo } from '../mundo'
import { nomePaisSimples } from '../pais'
import { destinations, trips } from './store'

// Coordenadas são buscadas em segundo plano: salvar nunca espera por isso nem falha por causa disso.
const tentadas = new Set<string>()
let rodando: Promise<void> | null = null
type Tabela = { update(id: string, p: object): void }

/** Só aceita resultado da busca que caia DENTRO do país do registro (evita "Foz do Iguaçu" no Atlântico ou em outro país). */
async function resolver(paises: PaisGeo[], r: { place: string; country_code: string }) {
  try {
    const achados = await buscarLugar(`${r.place}, ${nomePaisSimples(r.country_code)}`, r.country_code)
    const a = achados.find((x) => pontoNoPais(paises, r.country_code, x.latitude, x.longitude))
    if (a) return { latitude: a.latitude, longitude: a.longitude, coords_ok: true }
  } catch { /* sem internet, limite de uso ou serviço fora: usa o centro do país e tenta de novo depois */ }
  return null
}

/**
 * Completa e AUDITA as coordenadas (destinos e viagens): as pendentes são buscadas; as que já estavam salvas
 * mas caem fora do país (country_code) são refeitas via Nominatim ou trocadas pelo centro do país.
 * `refazer` tenta de novo as que já falharam nesta sessão.
 */
export function completarCoordenadas(refazer = false): Promise<void> {
  if (refazer) tentadas.clear()
  return (rodando ??= (async () => {
    const paises = await carregarPaises('50m')
    const todos = [
      ...destinations.all().map((r) => ({ r, tab: destinations as unknown as Tabela })),
      ...trips.all().map((r) => ({ r, tab: trips as unknown as Tabela })),
    ]
    // 1) auditoria local (não precisa de internet): coordenada fora do país volta a ser pendente, com o centro do país como reserva
    for (const { r, tab } of todos) {
      if (!coordenadasValidas(r.latitude, r.longitude)) continue
      if (popularPlaces.some((p) => p.country_code === r.country_code && p.latitude === r.latitude && p.longitude === r.longitude)) continue // coordenada do catálogo (inclui ilhas fora da malha)
      if (!paises.some((p) => p.alfa2 === r.country_code.toUpperCase()) || pontoNoPais(paises, r.country_code, r.latitude, r.longitude!)) continue
      const c = coordenadasDoPais(paises, r.country_code, null, null)
      tab.update(r.id, { ...(c ? { latitude: c.latitude, longitude: c.longitude } : {}), coords_ok: false })
      r.coords_ok = false
    }
    if (!navigator.onLine) return
    const pendentes = todos.filter((x) => !x.r.coords_ok && !tentadas.has(x.r.id))
    for (const { r, tab } of pendentes) {
      tentadas.add(r.id)
      const emprestada = 'destination_id' in r && r.destination_id ? destinations.all().find((d) => d.id === r.destination_id && d.coords_ok) : undefined
      if (emprestada && pontoNoPais(paises, r.country_code, emprestada.latitude!, emprestada.longitude!)) { tab.update(r.id, { latitude: emprestada.latitude, longitude: emprestada.longitude, coords_ok: true }); continue }
      const achou = await resolver(paises, r)
      if (achou) { tab.update(r.id, achou); continue }
      // Regra de salvamento: nada fora do país; sem resultado bom, usa o centro do país (e segue pendente para tentar de novo depois)
      const seguro = coordenadasDoPais(paises, r.country_code, r.latitude, r.longitude)
      if (seguro && (seguro.corrigida || !coordenadasValidas(r.latitude, r.longitude))) tab.update(r.id, { latitude: seguro.latitude, longitude: seguro.longitude })
    }
  })().finally(() => (rodando = null)))
}
