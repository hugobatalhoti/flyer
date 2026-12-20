// Verifica o contraste WCAG AA de todos os pares de tokens de src/index.css, nos dois temas.
// Uso: npm run check:contrast  (sai com código 1 se algum par reprovar)
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

function block(selector) {
  const m = css.match(new RegExp(`(?:^|\\n)${selector}\\s*\\{([^}]*)\\}`))
  if (!m) throw new Error(`Bloco ${selector} não encontrado em index.css`)
  const vars = {}
  for (const line of m[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars[line[1]] = line[2].trim()
  return vars
}

const base = block(':root')
const themes = { claro: base, escuro: { ...base, ...block('\\.dark') } }

// ---------- conversão de cor ----------
function parseColor(value, vars, depth = 0) {
  value = value.trim()
  const ref = value.match(/^var\(--([\w-]+)\)$/)
  if (ref) {
    if (depth > 5 || !(ref[1] in vars)) throw new Error(`Token inválido: ${value}`)
    return parseColor(vars[ref[1]], vars, depth + 1)
  }
  const ok = value.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*\)$/)
  if (ok) {
    const L = ok[2] ? parseFloat(ok[1]) / 100 : parseFloat(ok[1])
    return oklchToLinear(L, parseFloat(ok[3]), parseFloat(ok[4]))
  }
  const hex = value.match(/^#([0-9a-f]{6})$/i)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      const s = c / 255
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
  }
  throw new Error(`Formato de cor não suportado: ${value}`)
}

function oklchToLab(L, C, h) {
  const r = (h * Math.PI) / 180
  return [L, C * Math.cos(r), C * Math.sin(r)]
}
function oklchToLinear(L, C, h) {
  const [l, a, b] = oklchToLab(L, C, h)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
  return rgb.map((c) => Math.min(1, Math.max(0, c)))
}
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
function toOklab(lin) {
  const [r, g, b] = lin
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
const deltaE = (a, b) => Math.hypot(...toOklab(a).map((v, i) => v - toOklab(b)[i]))

// ---------- pares a verificar: [texto/elemento, fundo, mínimo, descrição, tema opcional] ----------
const TEXTO = 4.5
const UI = 3
const pairs = []
const add = (fg, bg, min, desc, tema) => pairs.push({ fg, bg, min, desc, tema })
const superficies = ['background', 'card', 'popover', 'muted', 'secondary', 'accent', 'sidebar']

for (const s of superficies) add(s === 'background' ? 'foreground' : `${s}-foreground`, s, TEXTO, `Texto em ${s}`)
for (const s of superficies) add('muted-foreground', s, TEXTO, `Texto secundário em ${s}`)
for (const s of ['background', 'card', 'popover']) {
  add('input', s, UI, `Borda de campo, checkbox e switch em ${s}`)
  add('ring', s, UI, `Anel de foco em ${s}`)
  add('brand', s, UI, `Indicador do item ativo da navegação em ${s}`)
  add('destructive', s, TEXTO, `Texto de erro em ${s}`)
}
// Cor de cada pessoa (nunca sozinha: sempre com nome ou iniciais) contra os fundos, nos dois temas
for (const p of ['person-hugo', 'person-cecilia']) {
  for (const s of ['background', 'card', 'popover', 'secondary']) add(p, s, UI, `Cor da pessoa (${p}) contra ${s}`)
}
// Cores semânticas de feedback e estado: texto/ícone sobre o fundo suave e sobre as superfícies
for (const t of ['success', 'warning', 'info']) {
  add(t, `${t}-soft`, TEXTO, `Feedback ${t}: texto sobre o fundo suave`)
  for (const s of ['background', 'card', 'popover']) add(t, s, TEXTO, `Feedback ${t}: texto sobre ${s}`)
}
add('destructive', 'destructive-soft', TEXTO, 'Feedback erro: texto sobre o fundo suave')
for (const t of ['success-soft', 'warning-soft', 'info-soft', 'destructive-soft']) add('foreground', t, TEXTO, `Texto comum sobre ${t}`)
add('primary-foreground', 'primary', TEXTO, 'Texto do botão principal')
add('primary-foreground', 'primary-hover', TEXTO, 'Texto do botão principal (hover)')
add('destructive-foreground', 'destructive', TEXTO, 'Botão destrutivo')
add('destructive-foreground', 'destructive-hover', TEXTO, 'Botão destrutivo (hover)')
add('sidebar-primary-foreground', 'sidebar-primary', TEXTO, 'Item ativo da barra lateral')

// Barra de progresso: o limite do preenchimento contra o trilho (cinza)
add('primary-border', 'secondary', UI, 'Progresso: contorno do preenchimento contra o trilho')
add('primary', 'secondary', UI, 'Progresso: preenchimento Aqua contra o trilho', 'escuro')
add('input', 'card', UI, 'Progresso: borda do trilho contra o cartão')

// Mapa: marcadores (contorno e preenchimento) contra terra, oceano e países visitados; a terra contra o oceano
for (const fundo of ['map-land', 'map-ocean', 'map-visited', 'map-visited-hover']) {
  add('marker-outline', fundo, UI, `Mapa: contorno do marcador contra ${fundo}`)
  add('marker', fundo, UI, `Mapa: marcador contra ${fundo}`, 'escuro')
}
add('marker-outline', 'card', UI, 'Mapa: contorno do marcador contra o cartão')
add('marker', 'card', UI, 'Mapa: marcador contra o cartão', 'escuro')

// Toasts (Sonner): texto, descrição, ícone e botão de ação contra o fundo sólido
add('toast-text', 'toast-bg', TEXTO, 'Toast: texto')
add('toast-muted', 'toast-bg', TEXTO, 'Toast: descrição e ícone')
add('toast-text', 'toast-action-bg', TEXTO, 'Toast: botão de ação')
add('toast-bg', 'background', UI, 'Toast: fundo sólido contra a página')

for (let i = 1; i <= 5; i++) {
  add(`chart-${i}`, 'card', UI, `Gráfico: série ${i} contra o cartão`)
  add(`chart-${i}`, 'background', UI, `Gráfico: série ${i} contra a página`)
}

let falhas = 0
for (const [nome, vars] of Object.entries(themes)) {
  console.log(`\n=== Tema ${nome} ===`)
  for (const p of pairs) {
    if (p.tema && p.tema !== nome) continue
    let r
    try {
      r = ratio(parseColor(`var(--${p.fg})`, vars), parseColor(`var(--${p.bg})`, vars))
    } catch (e) {
      console.log(`  ✗ ${p.desc}: ${e.message}`)
      falhas++
      continue
    }
    const ok = r >= p.min
    if (!ok) falhas++
    console.log(`  ${ok ? '✓' : '✗'} ${r.toFixed(2).padStart(5)}:1  (mín ${p.min})  ${p.desc}  [${p.fg} / ${p.bg}]`)
  }
  // Séries do gráfico precisam ser distinguíveis entre si, não só por matiz
  for (let i = 1; i <= 5; i++) {
    for (let j = i + 1; j <= 5; j++) {
      const d = deltaE(parseColor(`var(--chart-${i})`, vars), parseColor(`var(--chart-${j})`, vars))
      if (d < 0.08) {
        console.log(`  ✗ Gráfico: séries ${i} e ${j} muito parecidas (ΔE ${d.toFixed(3)} < 0.08)`)
        falhas++
      }
    }
  }
}

console.log(falhas ? `\n✗ ${falhas} combinação(ões) reprovada(s).` : '\n✓ Todos os pares passaram no WCAG AA nos dois temas.')
process.exit(falhas ? 1 : 0)
