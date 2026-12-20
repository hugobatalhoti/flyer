import { RAIO_CIDADE_KM, dentroDaCidade, type Ponto } from './roteiro'
import type { ItineraryItem, Trip } from './types'

/** Centro de Curitiba (Nominatim) e coordenadas dos lugares do roteiro, já validadas dentro da cidade. */
export const CENTRO_CURITIBA: Ponto = { lat: -25.4296, lng: -49.2713 }
export const INICIO = '2027-03-26', FIM = '2027-03-29'

type SementeItem = {
  chave: string; dia: string; diaRotulo: string; title: string; time: string | null
  place?: string; lat?: number; lng?: number; opening_hours?: string; open_time?: string; close_time?: string; open_24h?: boolean; duration_min?: number; notes: string
}

/** Horários são sugestões de ritmo leve e podem ser editados. */
export const SEMENTES_CURITIBA: SementeItem[] = [
  { chave: 'curitiba-2027:sex-chegada', dia: '2027-03-26', diaRotulo: 'sexta 26/03', title: 'Chegada e check-in na hospedagem', time: null, notes: 'Chegada prevista à noite; só descansar.' },
  { chave: 'curitiba-2027:sab-barigui', dia: '2027-03-27', diaRotulo: 'sábado 27/03', title: 'Parque Barigui: ver as capivaras', time: '09:30', place: 'Parque Barigui, Curitiba', lat: -25.4276, lng: -49.3098, open_24h: true, duration_min: 120, notes: 'As capivaras ficam nos gramados ao redor do lago; não alimentar nem se aproximar.' },
  { chave: 'curitiba-2027:sab-almoco', dia: '2027-03-27', diaRotulo: 'sábado 27/03', title: 'Almoço em Santa Felicidade (sugestão)', time: '12:30', duration_min: 90, notes: 'Escolher o restaurante depois. Fica ao lado do Parque Tingui.' },
  { chave: 'curitiba-2027:sab-tingui', dia: '2027-03-27', diaRotulo: 'sábado 27/03', title: 'Parque Tingui e Memorial Ucraniano', time: '14:30', place: 'Parque Tingui, Santa Felicidade, Curitiba', lat: -25.4006, lng: -49.3045, opening_hours: 'Memorial Ucraniano 10h-18h, terça a domingo', open_time: '06:00', close_time: '20:00', duration_min: 150, notes: 'Visitar o memorial antes das 18h; o parque também tem muitas capivaras.' },
  { chave: 'curitiba-2027:dom-largo-da-ordem', dia: '2027-03-28', diaRotulo: 'domingo 28/03', title: 'Feira do Largo da Ordem, Centro Histórico', time: '09:30', place: 'Largo da Ordem, Curitiba', lat: -25.4276, lng: -49.2725, opening_hours: 'domingos', open_time: '09:00', close_time: '14:00', duration_min: 180, notes: 'Chegar antes do almoço; a tarde fica livre para descansar ou incluir algo novo.' },
  { chave: 'curitiba-2027:seg-livre', dia: '2027-03-29', diaRotulo: 'segunda 29/03', title: 'Manhã livre e check-out', time: null, notes: 'Ajustar quando o horário do voo de volta for definido.' },
]

export const ehCuritiba = (t: Pick<Trip, 'name' | 'place'>) => /curitiba/i.test(`${t.name} ${t.place}`.normalize('NFD').replace(/\p{M}/gu, ''))

export type Situacao = 'ok' | 'corrigir' | 'outro'
/** Período salvo: 26 a 29/03/2027 (ok), 29 a 29/03/2027 (efeito do bug do seletor: corrigir) ou outro (não mexe). */
export function situacaoDoPeriodo(t: Pick<Trip, 'start_date' | 'end_date'>): Situacao {
  if (t.start_date === INICIO && t.end_date === FIM) return 'ok'
  if (t.start_date === FIM && t.end_date === FIM) return 'corrigir'
  return 'outro'
}

export type NovoItem = Omit<ItineraryItem, 'id' | 'created_at' | 'updated_at'>

/**
 * Itens a criar (idempotente: quem já existe pelo seed_key é ignorado; nada existente é alterado).
 * Se o período não é o esperado, os itens vão para "Ideias" (sem dia) com o dia sugerido nas notas.
 */
export function itensParaSemear(tripId: string, situacao: Situacao, existentes: Pick<ItineraryItem, 'seed_key' | 'trip_id'>[]): NovoItem[] {
  const jaTem = new Set(existentes.filter((i) => i.trip_id === tripId).map((i) => i.seed_key))
  return SEMENTES_CURITIBA.filter((s) => !jaTem.has(s.chave)).map((s, n) => ({
    trip_id: tripId, day: situacao === 'outro' ? null : s.dia, title: s.title, time: s.time, place: s.place ?? '',
    notes: situacao === 'outro' ? `Dia sugerido: ${s.diaRotulo}. ${s.notes}` : s.notes,
    place_name: s.place ?? null, place_lat: s.lat ?? null, place_lng: s.lng ?? null,
    opening_hours: s.opening_hours ?? '', open_time: s.open_time ?? null, close_time: s.close_time ?? null, open_24h: s.open_24h ?? false,
    duration_min: s.duration_min ?? null, sort_order: n, seed_key: s.chave,
  }))
}

export const coordenadasDaSementeValidas = () => SEMENTES_CURITIBA.filter((s) => s.lat != null).every((s) => dentroDaCidade({ lat: s.lat!, lng: s.lng! }, CENTRO_CURITIBA, RAIO_CIDADE_KM))
