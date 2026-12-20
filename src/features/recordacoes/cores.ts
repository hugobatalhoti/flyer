import type { CapaFonte, Memory, SpineColor } from '@/lib/types'

/**
 * Cores de capa e lombada. As do seletor são discretas (sem marrom); as "antigas" continuam valendo só para os livros que já têm essa cor.
 * `texto` NÃO é escolhido à mão: sai de `corDoTexto`, que garante contraste mínimo de 4,5:1 (WCAG AA).
 */
export const cores: Record<SpineColor, { rotulo: string; base: string; antiga?: boolean }> = {
  branco: { rotulo: 'Branco', base: '#fafafa' },
  cinza_claro: { rotulo: 'Cinza claro', base: '#d4d4d8' },
  cinza: { rotulo: 'Cinza', base: '#71717a' },
  grafite: { rotulo: 'Grafite', base: '#2b2f36' },
  preto: { rotulo: 'Preto', base: '#0a0a0a' },
  aqua: { rotulo: 'Aqua Splash', base: '#85ced1' },
  azul_acinzentado: { rotulo: 'Azul acinzentado', base: '#5b748b' },
  verde_salvia: { rotulo: 'Verde sálvia', base: '#9caf88' },
  rosa_antigo: { rotulo: 'Rosa antigo', base: '#c9a0a0' },
  lilas: { rotulo: 'Lilás acinzentado', base: '#a89cb8' },
  // antigas (não aparecem no seletor)
  vinho: { rotulo: 'Vinho', base: '#6b1f2a', antiga: true },
  verde: { rotulo: 'Verde', base: '#1f4d3a', antiga: true },
  azul: { rotulo: 'Azul', base: '#1f3a5f', antiga: true },
  mostarda: { rotulo: 'Mostarda', base: '#86600f', antiga: true },
  ameixa: { rotulo: 'Ameixa', base: '#4a2a5e', antiga: true },
}
export const listaCores = (Object.keys(cores) as SpineColor[]).filter((c) => !cores[c].antiga)

const luz = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export const contraste = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

export const TEXTO_CLARO = '#fafafa', TEXTO_ESCURO = '#18181b'
/** Texto claro ou escuro, o que tiver mais contraste com a capa (sempre ≥ 4,5:1 nas cores acima). */
export const corDoTexto = (fundo: string) => (contraste(fundo, TEXTO_CLARO) >= contraste(fundo, TEXTO_ESCURO) ? TEXTO_CLARO : TEXTO_ESCURO)
export const textoDaCapa = (c: SpineColor) => corDoTexto(cores[c]?.base ?? '#2b2f36')

/** Capa lisa com um brilho fino na dobra da lombada (sem sombras pesadas). */
export const couro = (c: SpineColor) => {
  const b = cores[c]?.base ?? '#2b2f36'
  return `linear-gradient(90deg, color-mix(in oklab, ${b} 88%, white) 0%, ${b} 10%, ${b} 100%)`
}

/** Número estável (0 a 1) a partir do id: a mesma altura de lombada a cada visita. */
export function hashDe(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) }
  return ((h >>> 0) % 1000) / 1000
}

export const anoDe = (m: Pick<Memory, 'happened_on'>) => (m.happened_on ? m.happened_on.slice(0, 4) : '')
export const corPadrao = (n: number): SpineColor => listaCores[n % listaCores.length]

/** Fontes do título da capa: todas vêm empacotadas no app (funcionam offline). `escala` compensa o tamanho visual das manuscritas. */
export const fontesDeCapa: Record<CapaFonte, { rotulo: string; familia: string; escala: number }> = {
  padrao: { rotulo: 'Padrão', familia: "ui-serif, Georgia, 'Times New Roman', serif", escala: 1 },
  classica: { rotulo: 'Clássica', familia: "'Playfair Display', Georgia, serif", escala: 1 },
  elegante: { rotulo: 'Elegante', familia: "'Cormorant Garamond', Georgia, serif", escala: 1.15 },
  manuscrita: { rotulo: 'Manuscrita', familia: "'Dancing Script', cursive", escala: 1.2 },
  caderno: { rotulo: 'Caderno', familia: "'Caveat', cursive", escala: 1.3 },
  moderna: { rotulo: 'Moderna', familia: "'Inter Variable', system-ui, sans-serif", escala: 0.92 },
}
export const listaFontes = Object.keys(fontesDeCapa) as CapaFonte[]
