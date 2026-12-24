// Vigia de passagens: consulta o Google Voos (pela SerpApi, plano grátis de 250 buscas por mês) para cada alerta do app e para os dias próximos,
// guarda o preço das boas opções e só avisa quando uma fica bem abaixo do normal, depois de conferir que é um bilhete único.
// Roda uma vez por dia no GitHub Actions (.github/workflows/passagens.yml).
// O registro de lá é público: nunca imprimir rota, datas, preços ou nomes.
import { bilheteUnico, chaveDoAviso, filtroDeEscalas, lerResposta, melhorVoo, motivoDoAviso, planejarBuscas, podeAvisar, precoNormal, textoEscalas } from '../src/lib/alertaPassagem.ts'

const { SUPABASE_URL: url, SUPABASE_SERVICE_KEY: chave, SERPAPI_KEY: serp, SERPAPI_URL: buscador = 'https://serpapi.com/search.json' } = process.env
if (!url || !chave || !serp) { console.log('Faltam os secrets SUPABASE_URL, SUPABASE_SERVICE_KEY ou SERPAPI_KEY: nada a fazer.'); process.exit(0) }

const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
let n = 0
const reais = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const dia = (iso) => iso.split('-').reverse().slice(0, 2).join('/')
const banco = async (caminho, opcoes = {}) => {
  const r = await fetch(`${url}/rest/v1/${caminho}`, { ...opcoes, headers: { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', ...opcoes.headers } })
  if (!r.ok && r.status !== 409) throw new Error(`Banco: ${r.status} em ${caminho.split('?')[0]}`) // 409: aviso repetido, já enviado
  return opcoes.method === 'POST' ? r.status : r.json()
}
const buscar = async ({ alerta: a, ida, volta }, extra = {}) => {
  const q = new URLSearchParams({ engine: 'google_flights', departure_id: a.origin, arrival_id: a.destination_code, outbound_date: ida, return_date: volta, type: '1', stops: filtroDeEscalas(a.max_stops), adults: '1', currency: 'BRL', hl: 'pt-br', gl: 'br', ...extra, api_key: serp })
  const r = await fetch(`${buscador}?${q}`, { signal: AbortSignal.timeout(60_000) })
  if (!r.ok) throw new Error(`busca respondeu ${r.status}`) // nunca imprimir o endereço: ele leva a chave
  return r.json()
}

const [alertas, precos, perfis, enviados] = await Promise.all([
  banco('price_watches?select=*'), banco('price_logs?select=watch_id,observed_on,price,departure_on&order=observed_on.desc'),
  banco('profiles?select=person,notify_flights'), banco('notifications?select=milestone_key&milestone_key=like.passagem:*'),
])
const chaves = enviados.map((n) => n.milestone_key)
const limite60 = new Date(Date.parse(hoje) - 60 * 86_400_000).toISOString().slice(0, 10)

let falhas = 0
const achados = [] // a melhor data de cada alerta que ficou bem abaixo do normal
for (const busca of planejarBuscas(alertas, precos, hoje)) {
  const { alerta: a, ida, volta, dasDatas } = busca, rota = `Busca ${++n}`
  try {
    const lido = lerResposta(await buscar(busca), a.max_stops)
    if (!lido) { console.log(`${rota}: nenhuma opção boa`); continue }
    await banco('price_logs', { method: 'POST', body: JSON.stringify({ watch_id: a.id, observed_on: hoje, price: lido.preco, airline: [lido.companhia, textoEscalas(lido.escalas)].filter(Boolean).join(', '), departure_on: dasDatas ? null : ida, return_on: dasDatas ? null : volta }) })
    const vistos = precos.filter((p) => p.watch_id === a.id && !p.departure_on && p.observed_on >= limite60).map((p) => Number(p.price))
    const normal = precoNormal(vistos, lido.normal), motivo = motivoDoAviso(lido.preco, normal, Number(a.target_price))
    console.log(`${rota}: preço guardado${normal ? '' : ', normal ainda desconhecido'}`)
    if (!motivo || !podeAvisar(chaves, a.id, lido.preco, hoje)) continue
    const i = achados.findIndex((x) => x.busca.alerta.id === a.id)
    if (i < 0) achados.push({ busca, lido, normal, motivo })
    else if (lido.preco < achados[i].lido.preco) achados[i] = { busca, lido, normal, motivo }
  } catch (e) { falhas++; console.error(`${rota}: ${e.name === 'TimeoutError' ? 'a busca demorou demais' : e.message}`) }
}

// Conferir gasta 2 buscas, então é uma promoção por dia, em rodízio quando há mais de uma.
const achado = achados[Number(hoje.slice(8)) % achados.length]
const interessados = perfis.filter((p) => p.notify_flights !== false)
if (achado && interessados.length) {
  const { busca, normal, motivo } = achado, { alerta: a, ida, volta } = busca
  try {
    let { lido } = achado, unico = null
    if (lido.token) {
      const retorno = melhorVoo(await buscar(busca, { departure_token: lido.token }), a.max_stops)
      if (!retorno) unico = false // a ida é boa, mas a volta tem espera longa
      else {
        lido = { ...lido, preco: retorno.price }
        if (retorno.booking_token) unico = bilheteUnico(await buscar(busca, { booking_token: retorno.booking_token }))
      }
    }
    if (unico === false) console.log('Conferido: volta ruim ou bilhetes separados. Sem aviso.')
    else if (!motivoDoAviso(lido.preco, normal, Number(a.target_price))) console.log('Conferido: com a volta, o preço não está baixo. Sem aviso.')
    else {
      const detalhes = [lido.companhia, textoEscalas(lido.escalas)].filter(Boolean).join(', ')
      const mensagem = [
        `${a.label.split(',')[0]}, ${dia(ida)} a ${dia(volta)}: ${reais(lido.preco * 2)} para o casal, ida e volta.`,
        normal && normal > lido.preco && `O normal é ${reais(normal * 2)}.`, detalhes && `${detalhes}.`, unico == null && 'Confira as conexões antes de comprar.',
      ].filter(Boolean).join(' ')
      for (const { person } of interessados) {
        await banco('notifications', { method: 'POST', body: JSON.stringify({ from_person: null, to_person: person, kind: 'passagem', title: motivo === 'meta' ? 'Passagem no valor de vocês' : 'Passagem abaixo do normal', message: mensagem, link: `/destinos/${a.destination_id}?aba=passagens`, milestone_key: chaveDoAviso(a.id, lido.preco, hoje) }) })
      }
      console.log('Aviso enviado.')
    }
  } catch (e) { falhas++; console.error(`Conferência: ${e.name === 'TimeoutError' ? 'a busca demorou demais' : e.message}`) }
}
console.log(`Alertas: ${alertas.length}. Buscas: ${n}. Falhas: ${falhas}.`)
process.exit(falhas ? 1 : 0)
