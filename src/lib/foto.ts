import { nomePaisSimples } from './pais'

export type Capa = { url: string; source: 'wikipedia'; attribution: string }
type Referencia = { lat: number; lon: number }
type Resumo = { type?: string; coordinates?: { lat: number; lon: number }; title?: string; thumbnail?: { source: string }; originalimage?: { source: string }; content_urls?: { desktop?: { page?: string } } }
type Busca = (url: string) => Promise<Response>

const base = (lang: string) => `https://${lang}.wikipedia.org`
/** Thumbnails da Wikimedia só aceitam larguras "de degrau" (…/330px-X.jpg → …/1280px-X.jpg). */
const ampliar = (url: string) => url.replace(/\/\d+px-/, '/1280px-')

export function distanciaKm(a: Referencia, b: Referencia) {
  const rad = (x: number) => (x * Math.PI) / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

async function json<T>(f: Busca, url: string): Promise<T | null> {
  try {
    const r = await f(url)
    return r.ok ? ((await r.json()) as T) : null
  } catch { return null }
}

/** Resumo de uma página; devolve a capa só se for um artigo comum (não desambiguação) com imagem. */
async function resumo(f: Busca, lang: string, titulo: string, ref?: Referencia): Promise<Capa | null> {
  const r = await json<Resumo>(f, `${base(lang)}/api/rest_v1/page/summary/${encodeURIComponent(titulo.replace(/ /g, '_'))}`)
  if (!r || r.type !== 'standard') return null
  // Só serve artigo de LUGAR (tem coordenadas): evita "Bonito" virar o peixe. Com a posição conhecida, precisa estar perto (≤ 300 km).
  if (!r.coordinates || (ref && distanciaKm(ref, r.coordinates) > 300)) return null
  const url = r.thumbnail?.source ? ampliar(r.thumbnail.source) : r.originalimage?.source
  if (!url) return null
  return { url, source: 'wikipedia', attribution: `Foto: Wikipédia, artigo “${r.title ?? titulo}”${r.content_urls?.desktop?.page ? ` (${r.content_urls.desktop.page})` : ''}` }
}

/**
 * Busca a foto do lugar pela API REST da Wikipédia (sem chave): tenta o resumo da página com variações do nome
 * ("Cidade (País)", "Cidade") e, se nada servir, pesquisa o título. Nunca lança erro: sem internet, limite de uso
 * ou sem imagem devolve null.
 */
export async function buscarCapa(lugar: string, codigoPais: string, f: Busca = (u) => fetch(u), ref?: Referencia): Promise<Capa | null> {
  const pais = nomePaisSimples(codigoPais)
  const limpo = lugar.replace(/\s*\([^)]*\)\s*/g, ' ').trim()
  const candidatos = [...new Set([`${limpo} (${pais})`, lugar, limpo])].filter(Boolean)
  for (const lang of ['pt', 'en']) {
    for (const c of candidatos) { const r = await resumo(f, lang, c, ref); if (r) return r }
    const achados = await json<{ pages?: { key: string }[] }>(f, `${base(lang)}/w/rest.php/v1/search/title?q=${encodeURIComponent(`${limpo} ${pais}`)}&limit=5`)
    for (const p of achados?.pages ?? []) { const r = await resumo(f, lang, p.key, ref); if (r) return r }
  }
  return null
}

/** Reduz para no máximo ~1200 px e converte para WebP (no navegador). */
export async function prepararImagem(arquivo: Blob, maior = 1200): Promise<Blob> {
  const bmp = await createImageBitmap(arquivo)
  const k = Math.min(1, maior / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('Não consegui processar a imagem.'))), 'image/webp', 0.82))
}
