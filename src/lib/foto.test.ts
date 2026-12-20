import { describe, expect, it } from 'vitest'
import { buscarCapa } from './foto'

const resposta = (corpo: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(corpo) } as Response)
const resumo = (over = {}) => ({ type: 'standard', coordinates: { lat: -33.45, lon: -70.67 }, title: 'Santiago (Chile)', thumbnail: { source: 'https://upload.wikimedia.org/x/330px-Foto.jpg' }, content_urls: { desktop: { page: 'https://pt.wikipedia.org/wiki/Santiago_(Chile)' } }, ...over })

describe('busca de foto na Wikipédia', () => {
  it('usa o resumo da página, amplia o thumbnail e guarda a atribuição', async () => {
    const chamadas: string[] = []
    const capa = await buscarCapa('Santiago', 'CL', (u) => { chamadas.push(u); return resposta(resumo()) })
    expect(chamadas[0]).toContain('pt.wikipedia.org/api/rest_v1/page/summary/Santiago_(Chile)')
    expect(capa?.url).toContain('/1280px-Foto.jpg')
    expect(capa?.attribution).toContain('Wikipédia')
    expect(capa?.source).toBe('wikipedia')
  })
  it('pula páginas de desambiguação e usa a busca de título', async () => {
    const f = (u: string) => {
      if (u.includes('/search/title')) return resposta({ pages: [{ key: 'Bonito_(Mato_Grosso_do_Sul)' }] })
      if (u.includes('Bonito_(Mato_Grosso_do_Sul)') && !u.includes('Brasil')) return resposta(resumo({ title: 'Bonito (Mato Grosso do Sul)' }))
      return resposta({ type: 'disambiguation' })
    }
    expect((await buscarCapa('Bonito', 'BR', f))?.attribution).toContain('Bonito (Mato Grosso do Sul)')
  })
  it('ignora artigo que não é lugar (sem coordenadas) ou que está longe da posição conhecida', async () => {
    const peixe = () => resposta(resumo({ coordinates: undefined, title: 'Bonito (peixe)' }))
    expect(await buscarCapa('Bonito', 'BR', peixe)).toBeNull()
    expect(await buscarCapa('Santiago', 'CL', () => resposta(resumo()), { lat: -21.12, lon: -56.48 })).toBeNull()
    expect(await buscarCapa('Santiago', 'CL', () => resposta(resumo()), { lat: -33.4, lon: -70.6 })).not.toBeNull()
  })
  it('falha de rede, erro HTTP ou página sem imagem devolve null, sem lançar erro', async () => {
    expect(await buscarCapa('Lugar', 'BR', () => Promise.reject(new Error('sem internet')))).toBeNull()
    expect(await buscarCapa('Lugar', 'BR', () => resposta({}, false))).toBeNull()
    expect(await buscarCapa('Lugar', 'BR', () => resposta({ type: 'standard', title: 'Lugar' }))).toBeNull()
  })
})
