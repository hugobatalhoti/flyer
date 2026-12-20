import { useSyncExternalStore } from 'react'
import type { Currency } from '@/lib/types'

// Preferência deste aparelho (como o tema): moeda padrão.
const chave = 'flyer:moeda-padrao'
const ouv = new Set<() => void>()
export const useDefaultCurrency = () =>
  useSyncExternalStore(
    (f) => (ouv.add(f), () => ouv.delete(f)),
    () => (localStorage.getItem(chave) as Currency | null) ?? 'BRL',
  )
export function setDefaultCurrency(c: Currency) {
  localStorage.setItem(chave, c)
  ouv.forEach((f) => f())
}
