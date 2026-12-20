import { useSyncExternalStore } from 'react'

// Modo discreto: valores em R$ aparecem borrados ("R$ •,••"). Fica salvo neste aparelho e no perfil.
const chave = 'flyer:discreto'
const ouv = new Set<() => void>()
export const discretoAtivo = () => localStorage.getItem(chave) === '1'
export const useDiscreto = () => useSyncExternalStore((f) => (ouv.add(f), () => ouv.delete(f)), discretoAtivo)
export function definirDiscreto(v: boolean) {
  localStorage.setItem(chave, v ? '1' : '0')
  ouv.forEach((f) => f())
}
