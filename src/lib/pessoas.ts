import type { Person } from './types'

// Classes literais para o Tailwind enxergar. Os tokens estão em index.css (--person-hugo e --person-cecilia).
export const corPessoa: Record<Person, { fundo: string; texto: string; anel: string; var: string }> = {
  hugo: { fundo: 'bg-person-hugo', texto: 'text-person-hugo', anel: 'ring-person-hugo', var: 'var(--person-hugo)' },
  cecilia: { fundo: 'bg-person-cecilia', texto: 'text-person-cecilia', anel: 'ring-person-cecilia', var: 'var(--person-cecilia)' },
}
