import { beforeEach, describe, expect, it, vi } from 'vitest'

const buscarCapa = vi.fn(async () => ({ url: 'https://wiki/automatica.jpg', source: 'wikipedia', attribution: 'x' }))
vi.mock('../foto', () => ({ buscarCapa, prepararImagem: vi.fn() }))
const linhas: Record<string, unknown>[] = []
const update = vi.fn()
vi.mock('./store', () => ({ destinations: { all: () => linhas, update }, sincronizar: async () => {} }))
vi.mock('./supabase', () => ({ supabase: null }))
const { buscarFotoDoDestino, completarFotos } = await import('./fotos')

const { semCapaIntocada } = await import('../capa')

describe('fotos escolhidas pelo casal', () => {
  beforeEach(() => { linhas.length = 0; vi.clearAllMocks() })
  it('nunca são trocadas pela busca automática', async () => {
    linhas.push({ id: '1', place: 'Curitiba', cover_url: 'https://banco/minha.webp', cover_source: 'upload' }, { id: '2', place: 'Paraty', cover_url: 'https://site/foto.jpg', cover_source: 'link' }, { id: '3', place: 'Bonito', cover_url: null, cover_source: 'nenhuma' })
    await completarFotos()
    expect(buscarCapa).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })
  it('mudar o status num aparelho desatualizado não reenvia a foto antiga', () => {
    const linha = { id: '1', status: 'planejando', cover_url: 'velha', cover_source: 'wikipedia', cover_attribution: 'x' }
    expect(semCapaIntocada('destinations', linha, { status: 'planejando' })).toEqual({ id: '1', status: 'planejando' })
    expect(semCapaIntocada('destinations', linha, { cover_url: 'nova' })).toBe(linha)
  })
  it('só um destino novo, sem foto, ganha a automática', async () => {
    linhas.push({ id: '4', place: 'Gramado', country_code: 'BR', cover_url: null, cover_source: null })
    await completarFotos()
    expect(update).toHaveBeenCalledTimes(1)
    expect(update.mock.calls[0][2]).toBe('completarCapa') // e, no servidor, só se ainda não houver foto
  })
  it('"Buscar sozinho" troca a foto escolhida em dois passos, porque o banco a protege', async () => {
    linhas.push({ id: '5', place: 'Paraty', country_code: 'BR', cover_url: 'https://banco/minha.webp', cover_source: 'upload' })
    await buscarFotoDoDestino('5', true)
    expect(update.mock.calls.map((c) => c[1].cover_source)).toEqual(['nenhuma', 'wikipedia'])
  })
})
