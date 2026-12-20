// Busca de lugares no Nominatim (OpenStreetMap), em segundo plano ao salvar um destino ou viagem.
// A política do serviço pede no máximo 1 consulta por segundo, então espaçamos as chamadas.
export type ResultadoLugar = { nome: string; latitude: number; longitude: number }
let ultima = 0

export async function buscarLugar(consulta: string, pais?: string): Promise<ResultadoLugar[]> {
  const espera = ultima + 1100 - Date.now()
  if (espera > 0) await new Promise((r) => setTimeout(r, espera))
  ultima = Date.now()
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({
    q: consulta, format: 'jsonv2', limit: '5', 'accept-language': 'pt-BR', ...(pais ? { countrycodes: pais.toLowerCase() } : {}),
  }).toString()
  const r = await fetch(url)
  if (!r.ok) throw new Error('A busca de lugares não respondeu. Preencha as coordenadas à mão.')
  const dados = (await r.json()) as { display_name: string; lat: string; lon: string }[]
  return dados.map((d) => ({ nome: d.display_name, latitude: Number(d.lat), longitude: Number(d.lon) }))
}
