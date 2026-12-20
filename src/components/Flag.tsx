import { useEffect, useState } from 'react'
import { nomePaisSimples as nomePais } from '@/lib/pais'

type Mapa = Record<string, string>
let carregando: Promise<Mapa> | null = null
const carregar = () => (carregando ??= import('country-flag-icons/string/3x2').then((m) => m as unknown as Mapa))

/** Bandeira (SVG da biblioteca country-flag-icons, carregada sob demanda). */
export function Flag({ code, className = 'h-4 w-6' }: { code: string; className?: string }) {
  const [svg, setSvg] = useState<string>()
  useEffect(() => {
    let vivo = true
    void carregar().then((m) => vivo && setSvg(m[code.toUpperCase()]))
    return () => { vivo = false }
  }, [code])
  return <span aria-hidden className={`inline-block shrink-0 overflow-hidden rounded-[2px] border border-border bg-muted [&>svg]:size-full ${className}`} dangerouslySetInnerHTML={{ __html: svg ?? '' }} />
}


export async function listarPaises() {
  const m = await carregar()
  return Object.keys(m).map((code) => ({ code, nome: nomePais(code) })).filter((p) => p.nome !== p.code).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}
export { nomePaisSimples as nomePais } from '@/lib/pais'
