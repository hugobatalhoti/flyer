import { describe, expect, it } from 'vitest'
import { catalogoChecklist } from './catalogos/checklist'
import { catalogoDaViagem, gerarChecklist, porCategoria } from './checklist'
import type { ChecklistItem, Person } from './types'

let n = 0
const item = (p: Partial<ChecklistItem>): ChecklistItem => ({ id: `i${++n}`, created_at: `2026-01-${String(n % 28 + 1).padStart(2, '0')}`, updated_at: '', trip_id: 't', text: 'x', done: false, owner: 'hugo', created_by: 'hugo', checked_by: null, checked_at: null, category: null, catalog_key: null, ...p })
/** Aplica o resultado da geração, como o app faz, para testar a idempotência. */
const aplicar = (existentes: ChecklistItem[], pais: string) => {
  const { inserir, associar } = gerarChecklist(existentes, pais)
  const atualizados = existentes.map((i) => { const a = associar.find((x) => x.id === i.id); return a ? { ...i, catalog_key: a.catalog_key, category: a.category } : i })
  return [...atualizados, ...inserir.map((x) => item({ text: x.text, owner: x.owner, category: x.category, catalog_key: x.catalog_key }))]
}
const textos = (l: ChecklistItem[], dono: Person) => l.filter((i) => i.owner === dono).map((i) => i.text)

describe('catálogo do checklist', () => {
  it('tem as seis categorias pedidas e chaves únicas', () => {
    expect(new Set(catalogoChecklist.map((c) => c.categoria))).toEqual(new Set(['documentos', 'roupas', 'higiene', 'eletronicos', 'conforto', 'antes']))
    expect(new Set(catalogoChecklist.map((c) => c.key)).size).toBe(catalogoChecklist.length)
  })
  it('itens só internacionais ficam fora das viagens no Brasil', () => {
    const br = catalogoDaViagem('BR').map((c) => c.nome), fora = catalogoDaViagem('CL').map((c) => c.nome)
    for (const nome of ['Passaporte', 'Adaptador de tomada', 'Chip ou eSIM']) { expect(br).not.toContain(nome); expect(fora).toContain(nome) }
    expect(fora.length - br.length).toBe(3)
  })
})

describe('geração idempotente do checklist', () => {
  it('cria a lista completa para cada pessoa, gravando a catalog_key', () => {
    const lista = aplicar([], 'CL')
    expect(lista.filter((i) => i.owner === 'hugo')).toHaveLength(catalogoChecklist.length)
    expect(lista.filter((i) => i.owner === 'cecilia')).toHaveLength(catalogoChecklist.length)
    expect(lista.every((i) => i.catalog_key)).toBe(true)
  })
  it('rodar de novo não duplica nada', () => {
    const uma = aplicar([], 'CL')
    const g = gerarChecklist(uma, 'CL')
    expect(g.inserir).toEqual([]); expect(g.associar).toEqual([])
    expect(aplicar(uma, 'CL')).toHaveLength(uma.length)
  })
  it('viagem no Brasil não recebe itens só internacionais', () => {
    expect(textos(aplicar([], 'BR'), 'hugo')).not.toContain('Passaporte')
  })
  it('item existente com o mesmo nome ganha a chave, sem duplicar nem perder o "feito"', () => {
    const existente = item({ id: 'ex', text: 'passaporte (viagem internacional)', done: true, checked_by: 'hugo', category: 'documentos' })
    const lista = aplicar([existente], 'CL')
    const passaportes = lista.filter((i) => i.owner === 'hugo' && /passaporte/i.test(i.text))
    expect(passaportes).toHaveLength(1)
    expect(passaportes[0]).toMatchObject({ id: 'ex', done: true, catalog_key: 'documentos:passaporte' })
  })
  it('itens manuais e itens da outra pessoa são preservados', () => {
    const manual = item({ text: 'Levar o violão', category: 'outros' }), dela = item({ text: 'RG ou CNH', owner: 'cecilia', created_by: 'cecilia' })
    const lista = aplicar([manual, dela], 'CL')
    expect(textos(lista, 'hugo')).toContain('Levar o violão')
    expect(lista.filter((i) => i.owner === 'cecilia' && i.text === 'RG ou CNH')).toHaveLength(1)
    expect(lista.find((i) => i.id === dela.id)?.catalog_key).toBe('documentos:rg-ou-cnh')
  })
  it('agrupa por categoria na ordem do catálogo, com "Outros" por último e contador feitos/total', () => {
    const lista = aplicar([item({ text: 'Levar o violão', category: 'outros', done: true })], 'CL').filter((i) => i.owner === 'hugo')
    const g = porCategoria(lista)
    expect(g.map((x) => x.categoria)).toEqual(['documentos', 'roupas', 'higiene', 'eletronicos', 'conforto', 'antes', 'outros'])
    expect(g.at(-1)).toMatchObject({ feitos: 1, total: 1 })
  })
})
