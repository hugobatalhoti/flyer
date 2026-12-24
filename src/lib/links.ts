import { ORIGEM, type Meio } from './simulacao'
import { limparNomeDoLugar } from './lugar'

/** Links de busca já preenchidos (datas e duas pessoas). Só abrem o site: nenhuma chave, nenhum custo. */
export type Link = { rotulo: string; url: string }
export type Destino = { place: string; country_code: string; state_code?: string | null; pais: string }
const q = encodeURIComponent
const slug = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const br = (iso: string) => iso.split('-').reverse().join('/')

export function linksDeTransporte(meio: Meio, d: Destino, ida: string, volta: string, aereo?: { origem?: string; destino?: string }): Link[] {
  const nome = limparNomeDoLugar(d.place), completo = [nome, d.state_code, d.pais].filter(Boolean).join(', ')
  if (meio === 'carro') return [{ rotulo: 'Rota no Google Maps', url: `https://www.google.com/maps/dir/?api=1&origin=${q('Maringá, PR')}&destination=${q(completo)}&travelmode=driving` }]
  if (meio === 'aviao') {
    const de = aereo?.origem ?? ORIGEM.aeroporto, para = aereo?.destino
    return [
      { rotulo: 'Google Voos', url: `https://www.google.com/travel/flights?q=${q(`Flights from ${de} to ${para ?? completo} on ${ida} through ${volta} for 2 adults`)}&curr=BRL&hl=pt-BR&gl=BR` },
      ...(para ? [{ rotulo: 'Kayak', url: `https://www.kayak.com.br/flights/${de}-${para}/${ida}/${volta}/2adults` }] : []),
    ]
  }
  // Paraty não tem página própria saindo de Maringá na ClickBus; fora do Brasil, a busca geral é a que funciona
  if (d.country_code === 'BR' && d.state_code && slug(nome) !== 'paraty') {
    const s = `${slug(nome)}-${d.state_code.toLowerCase()}`
    return [
      { rotulo: 'ClickBus', url: `https://www.clickbus.com.br/onibus/${ORIGEM.slug}/${s}?departureDate=${ida}` },
      { rotulo: 'Quero Passagem', url: `https://queropassagem.com.br/onibus/${ORIGEM.slug}-para-${s}?partida=${br(ida)}` },
    ]
  }
  return [
    { rotulo: 'Trajetos no Rome2Rio', url: `https://www.rome2rio.com/pt/s/${q('Maringá')}/${q(nome)}` },
    { rotulo: 'Buscar passagem', url: `https://www.google.com/search?q=${q(`passagem de ônibus Maringá para ${completo}`)}` },
  ]
}

export function linksDeHospedagem(d: Destino, checkin: string, checkout: string): Link[] {
  const completo = [limparNomeDoLugar(d.place), d.state_code, d.pais].filter(Boolean).join(', ')
  return [
    { rotulo: 'Booking', url: `https://www.booking.com/searchresults.pt-br.html?ss=${q(completo)}&checkin=${checkin}&checkout=${checkout}&group_adults=2&no_rooms=1&group_children=0` },
    { rotulo: 'Airbnb', url: `https://www.airbnb.com.br/s/${q(completo.replace(/, /g, '--'))}/homes?checkin=${checkin}&checkout=${checkout}&adults=2` },
  ]
}

export const linkDoLugar = (lugar: string) => `https://www.google.com/maps/search/?api=1&query=${q(lugar)}`
