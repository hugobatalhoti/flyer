import type { Person } from './types'

// Classes literais para o Tailwind enxergar. Os tokens estão em index.css (--person-hugo e --person-cecilia).
export const corPessoa: Record<Person, { fundo: string; texto: string; anel: string; var: string }> = {
  hugo: { fundo: 'bg-person-hugo', texto: 'text-person-hugo', anel: 'ring-foreground/15', var: 'var(--person-hugo)' },
  cecilia: { fundo: 'bg-person-cecilia', texto: 'text-person-cecilia', anel: 'ring-foreground/15', var: 'var(--person-cecilia)' },
}
