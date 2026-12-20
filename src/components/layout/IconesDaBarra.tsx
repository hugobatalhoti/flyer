import type { SVGProps } from 'react'

/**
 * Ícones da barra inferior: cada um existe em traço (inativo) e preenchido (ativo), no mesmo desenho e na mesma grade de 24 px.
 * O preenchido usa fillRule evenodd para vazar os detalhes (porta, alça, ponteiro, lombada) em vez de depender da cor do fundo.
 */
type P = SVGProps<SVGSVGElement> & { cheio?: boolean }
const base = { viewBox: '0 0 24 24', 'aria-hidden': true, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function IconeVisaoGeral({ cheio, ...p }: P) {
  return cheio
    ? <svg {...base} fill="currentColor" {...p}><path fillRule="evenodd" d="M11.2 2.6a1.3 1.3 0 0 1 1.6 0l8 6.4c.3.25.5.6.5 1V19a2 2 0 0 1-2 2h-4.3v-5.5a1.7 1.7 0 0 0-1.7-1.7h-2.6a1.7 1.7 0 0 0-1.7 1.7V21H4.7a2 2 0 0 1-2-2v-9c0-.4.2-.75.5-1z" /></svg>
    : <svg {...base} fill="none" stroke="currentColor" strokeWidth={1.75} {...p}><path d="M3.7 10.1 12 3.5l8.3 6.6V19a1.5 1.5 0 0 1-1.5 1.5H15v-5a1.2 1.2 0 0 0-1.2-1.2h-3.6A1.2 1.2 0 0 0 9 15.5v5H5.2A1.5 1.5 0 0 1 3.7 19z" /></svg>
}
export function IconeViagens({ cheio, ...p }: P) {
  return cheio
    ? <svg {...base} fill="currentColor" {...p}><path fillRule="evenodd" d="M9.5 2.5h5A1.5 1.5 0 0 1 16 4v2.5h2.5A3.5 3.5 0 0 1 22 10v7.5a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 2 17.5V10a3.5 3.5 0 0 1 3.5-3.5H8V4a1.5 1.5 0 0 1 1.5-1.5zM9.5 6.5h5V4h-5zM2 12.3v1.4h20v-1.4z" /></svg>
    : <svg {...base} fill="none" stroke="currentColor" strokeWidth={1.75} {...p}><rect x="3" y="7" width="18" height="13.5" rx="3" /><path d="M9 7V4.6c0-.6.4-1 1-1h4c.6 0 1 .4 1 1V7M3 13h18" /></svg>
}
export function IconeDestinos({ cheio, ...p }: P) {
  return cheio
    ? <svg {...base} fill="currentColor" {...p}><path fillRule="evenodd" d="M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 0 0 0-19.6zM16.2 7.8 14.1 13.4 8.5 15.5 10.6 9.9z" /></svg>
    : <svg {...base} fill="none" stroke="currentColor" strokeWidth={1.75} {...p}><circle cx="12" cy="12" r="9.2" /><path d="m16.2 7.8-2.1 5.6a1 1 0 0 1-.6.6l-5.6 2.1 2.1-5.6a1 1 0 0 1 .6-.6z" /></svg>
}
export function IconeRecordacoes({ cheio, ...p }: P) {
  return cheio
    ? <svg {...base} fill="currentColor" {...p}><path fillRule="evenodd" d="M6.5 3h11A2.5 2.5 0 0 1 20 5.5v12a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-12A2.5 2.5 0 0 1 6.5 3zM8.3 4.6h1.4v14.8H8.3zM12 7.2h4.4v1.5H12z" /></svg>
    : <svg {...base} fill="none" stroke="currentColor" strokeWidth={1.75} {...p}><path d="M6.5 3h11A2.5 2.5 0 0 1 20 5.5v12a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-12A2.5 2.5 0 0 1 6.5 3zM8.5 3v17M12 7.5h4" /></svg>
}
