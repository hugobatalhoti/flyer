import { catalogoChecklist, ordemCategorias } from './catalogos/checklist'
import type { ChecklistCategory, ChecklistItem, Person } from './types'

export const pct = (feitos: number, total: number) => (total > 0 ? Math.round((feitos / total) * 100) : 0)

export function progresso(itens: ChecklistItem[]) {
  const feitos = itens.filter((i) => i.done).length
  return { feitos, total: itens.length, faltam: itens.length - feitos, pct: pct(feitos, itens.length) }
}

/** Progresso geral com o trecho de cada pessoa (itens concluídos de cada uma sobre o total dos dois). */
export function progressoGeral(itens: ChecklistItem[]) {
  const g = progresso(itens)
  const por = (p: Person) => { const meus = itens.filter((i) => i.owner === p); return { ...progresso(meus), feitosNoTotal: meus.filter((i) => i.done).length } }
  return { ...g, hugo: por('hugo'), cecilia: por('cecilia') }
}

/** Agrupa por categoria (itens sem categoria vão para "outros"), cada grupo com o seu "3/5". */
export function porCategoria(itens: ChecklistItem[]) {
  const mapa = new Map<ChecklistCategory, ChecklistItem[]>()
  for (const i of itens) mapa.set(i.category ?? 'outros', [...(mapa.get(i.category ?? 'outros') ?? []), i])
  return [...mapa.entries()].sort((a, b) => ordemCategorias.indexOf(a[0]) - ordemCategorias.indexOf(b[0])).map(([categoria, lista]) => ({ categoria, itens: lista, ...progresso(lista) }))
}

/** Pendentes primeiro (mais antigos antes); concluídos riscados e no fim. */
export const ordenarItens = (itens: ChecklistItem[]) => [
  ...itens.filter((i) => !i.done).sort((a, b) => a.created_at.localeCompare(b.created_at)),
  ...itens.filter((i) => i.done).sort((a, b) => (a.checked_at ?? '').localeCompare(b.checked_at ?? '')),
]

const sem = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)/g, '').trim().toLowerCase()

/** Itens do catálogo que valem para a viagem: os "só internacional" ficam de fora quando o destino é o Brasil. */
export const catalogoDaViagem = (paisDaViagem: string) => catalogoChecklist.filter((c) => !c.internacional || paisDaViagem.toUpperCase() !== 'BR')

/**
 * Gera a lista de cada pessoa a partir do catálogo, sem duplicar e sem apagar nada:
 * - item que já tem a catalog_key da pessoa não é criado de novo;
 * - item existente com o mesmo nome (sem acento, maiúscula ou parênteses) só ganha a catalog_key e a categoria;
 * - o resto do catálogo vira item novo. Rodar de novo com o resultado aplicado não muda nada (idempotente).
 */
export function gerarChecklist(existentes: ChecklistItem[], paisDaViagem: string, donos: Person[] = ['hugo', 'cecilia']) {
  const inserir: { owner: Person; text: string; category: ChecklistCategory; catalog_key: string }[] = []
  const associar: { id: string; catalog_key: string; category: ChecklistCategory }[] = []
  for (const dono of donos) {
    const meus = existentes.filter((i) => i.owner === dono)
    const chaves = new Set(meus.map((i) => i.catalog_key).filter(Boolean))
    const livres = meus.filter((i) => !i.catalog_key)
    for (const c of catalogoDaViagem(paisDaViagem)) {
      if (chaves.has(c.key)) continue
      const igual = livres.find((i) => sem(i.text) === sem(c.nome))
      if (igual) { associar.push({ id: igual.id, catalog_key: c.key, category: c.categoria }); livres.splice(livres.indexOf(igual), 1); continue }
      inserir.push({ owner: dono, text: c.nome, category: c.categoria, catalog_key: c.key })
    }
  }
  return { inserir, associar }
}
