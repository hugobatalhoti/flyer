import { describe, expect, it } from 'vitest'
import { destinoDaMeta, destinoDaViagem, urlsDaCapa } from './capa'
import { escolherFotoDoAlbum } from './recordacoes'
import type { Destination, Trip } from './types'
import { idFixo, planejarVinculos } from './vinculos'

const base = { created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' }
const dest = (id: string, place: string, extra: Partial<Destination> = {}): Destination => ({ ...base, id, place, country_code: 'BR', state_code: null, latitude: null, longitude: null, coords_ok: false, ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null, ...extra })
const viagem = (id: string, place: string, extra: Partial<Trip> = {}): Trip => ({ ...base, id, name: place, place, country_code: 'BR', latitude: -25.5, longitude: -48.3, coords_ok: true, destination_id: null, start_date: '2027-01-29', end_date: '2027-01-30', budget: 0, currency: 'BRL', status: 'planejando', approx_total: null, checklist_seeded: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null, ...extra })

describe('planejarVinculos', () => {
  it('mantém o vínculo que já existe', () => {
    const d = dest('d1', 'Curitiba')
    expect(planejarVinculos([viagem('t1', 'Curitiba', { destination_id: 'd1' })], [d])).toEqual({ ligar: [], criar: [], copiarCapa: [] })
  })
  it('liga pelo nome, ignorando acento, parênteses e estado', () => {
    const plano = planejarVinculos([viagem('t1', 'Foz do Iguaçu, PR'), viagem('t2', 'x', { name: 'Curitiba' })], [dest('d1', 'Foz do Iguacu'), dest('d2', 'Curitiba (PR)')])
    expect(plano.ligar).toEqual([{ tripId: 't1', destinoId: 'd1' }, { tripId: 't2', destinoId: 'd2' }])
    expect(plano.criar).toHaveLength(0)
  })
  it('cria o destino que falta, com id fixo, sem capa, e liga a viagem', () => {
    const plano = planejarVinculos([viagem('t1', 'Ilha do Mel')], [dest('d1', 'Curitiba')])
    expect(plano.criar).toHaveLength(1)
    expect(plano.criar[0].dados).toMatchObject({ place: 'Ilha do Mel', country_code: 'BR', cover_url: null, coords_ok: true })
    expect(plano.criar[0].tripIds).toEqual(['t1'])
    expect(planejarVinculos([viagem('t9', 'Ilha do Mel')], []).criar[0].id).toBe(plano.criar[0].id) // dois aparelhos, mesma linha
  })
  it('religa viagem cujo destino foi apagado', () => {
    expect(planejarVinculos([viagem('t1', 'Curitiba', { destination_id: 'sumiu' })], [dest('d1', 'Curitiba')]).ligar).toEqual([{ tripId: 't1', destinoId: 'd1' }])
  })
  it('copia imagem própria antiga só para destino sem capa e nunca sobrescreve', () => {
    const comImagem = { image_url: 'https://x/a.jpg' } as unknown as Partial<Trip>
    expect(planejarVinculos([viagem('t1', 'Curitiba', comImagem)], [dest('d1', 'Curitiba')]).copiarCapa).toEqual([{ destinoId: 'd1', url: 'https://x/a.jpg' }])
    expect(planejarVinculos([viagem('t1', 'Curitiba', comImagem)], [dest('d1', 'Curitiba', { cover_url: 'https://x/capa.jpg' })]).copiarCapa).toEqual([])
  })
  it('é idempotente: depois de aplicado não há mais nada a fazer', () => {
    const t = viagem('t1', 'Ilha do Mel')
    const plano = planejarVinculos([t], [])
    const criado = dest(plano.criar[0].id, 'Ilha do Mel')
    expect(planejarVinculos([{ ...t, destination_id: criado.id }], [criado])).toEqual({ ligar: [], criar: [], copiarCapa: [] })
  })
})

describe('idFixo', () => {
  it('gera UUID válido e estável', () => {
    expect(idFixo('a')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(idFixo('a')).toBe(idFixo('a'))
    expect(idFixo('a')).not.toBe(idFixo('b'))
  })
})

describe('urlsDaCapa', () => {
  const wiki = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Foto.jpg/1280px-Foto.jpg'
  it('Wikimedia: miniatura leve primeiro, original por último', () => {
    expect(urlsDaCapa(wiki, 'mini')).toEqual([wiki.replace('1280px', '330px'), wiki])
    expect(urlsDaCapa(wiki, 'card')[0]).toContain('/500px-')
    expect(urlsDaCapa(wiki, 'grande')[0]).toBe(wiki)
  })
  it('envio no bucket: miniatura "-t" para listas, original para o resto', () => {
    const u = 'https://x.supabase.co/storage/v1/object/public/destinos/abc-1.webp'
    expect(urlsDaCapa(u, 'mini')).toEqual(['https://x.supabase.co/storage/v1/object/public/destinos/abc-1-t.webp', u])
    expect(urlsDaCapa(u, 'banner')).toEqual([u])
  })
  it('sem capa, sem endereços; data URL e links ficam como estão', () => {
    expect(urlsDaCapa(null, 'mini')).toEqual([])
    expect(urlsDaCapa('data:image/webp;base64,AAA', 'mini')).toEqual(['data:image/webp;base64,AAA'])
  })
})

describe('destino de viagem e de meta', () => {
  const dests = [dest('d1', 'Curitiba'), dest('d2', 'Ilha do Mel')]
  it('resolve pelo vínculo', () => {
    expect(destinoDaViagem(viagem('t', 'x', { destination_id: 'd2' }), dests)?.id).toBe('d2')
    expect(destinoDaMeta({ trip_id: 't', destination_id: null }, [viagem('t', 'x', { destination_id: 'd1' })], dests)?.id).toBe('d1')
    expect(destinoDaMeta({ trip_id: null, destination_id: 'd2' }, [], dests)?.id).toBe('d2')
    expect(destinoDaMeta({ trip_id: null, destination_id: null }, [], dests)).toBeUndefined()
  })
})

describe('escolherFotoDoAlbum', () => {
  it('prefere horizontal; empate fica com a de melhor resolução e, depois, a primeira', () => {
    expect(escolherFotoDoAlbum([{ item: 'retrato', medida: { largura: 300, altura: 400 } }, { item: 'h1', medida: { largura: 400, altura: 300 } }, { item: 'h2', medida: { largura: 400, altura: 300 } }])).toBe('h1')
    expect(escolherFotoDoAlbum([{ item: 'p', medida: { largura: 400, altura: 300 } }, { item: 'g', medida: { largura: 800, altura: 600 } }])).toBe('g')
    expect(escolherFotoDoAlbum([{ item: 'a', medida: null }])).toBeNull()
  })
})
