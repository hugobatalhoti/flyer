import { caminhoDaMiniaturaDoDestino } from '../capa'
import { buscarCapa, prepararImagem } from '../foto'
import { destinations, sincronizar } from './store'
import { supabase } from './supabase'

const tentando = new Set<string>()

/** Busca a capa de um destino em segundo plano e guarda o resultado (ou marca "nenhuma" para não repetir). */
export async function buscarFotoDoDestino(id: string, forcar = false) {
  const d = destinations.all().find((x) => x.id === id)
  if (!d || tentando.has(id) || (!forcar && (d.cover_url || d.cover_source === 'nenhuma'))) return
  if (typeof navigator !== 'undefined' && !navigator.onLine) return
  tentando.add(id)
  try {
    const capa = await buscarCapa(d.place, d.country_code, undefined, d.coords_ok && d.latitude != null && d.longitude != null ? { lat: d.latitude, lon: d.longitude } : undefined)
    const atual = destinations.all().find((x) => x.id === id)
    if (!atual || (!forcar && atual.cover_url)) return // o usuário pôs uma foto enquanto isso
    // pedido por vocês ("Buscar sozinho"): solta antes a foto atual, senão o banco protege a escolhida e ignora a nova
    if (forcar && capa && (atual.cover_source === 'upload' || atual.cover_source === 'link')) removerFotoDoDestino(id)
    destinations.update(id, capa
      ? { cover_url: capa.url, cover_source: capa.source, cover_attribution: capa.attribution }
      : { cover_url: null, cover_source: 'nenhuma', cover_attribution: null }, forcar ? undefined : 'completarCapa')
  } finally { tentando.delete(id) }
}

let rodando: Promise<void> | null = null
/** Idempotente: só busca para destinos que ainda não têm foto nem tentativa anterior. Rodada única para os existentes. */
export function completarFotos(): Promise<void> {
  return (rodando ??= (async () => {
    await sincronizar() // primeiro os dados do servidor: a foto pode ter sido escolhida em outro aparelho
    for (const d of destinations.all().filter((x) => !x.cover_url && !x.cover_source)) await buscarFotoDoDestino(d.id)
  })().finally(() => (rodando = null)))
}

const comoDataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) })

/** Envia uma imagem do aparelho: ~1200 px em WebP, no bucket "destinos" do Supabase (ou no próprio aparelho, no modo local). */
export async function enviarFotoDoDestino(id: string, arquivo: File) {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.')
  const blob = await prepararImagem(arquivo)
  let url: string
  if (supabase) {
    const caminho = `${id}-${Date.now()}.webp` // nome novo a cada envio: sem "upsert" (que exigiria permissão de leitura no bucket)
    const { error } = await supabase.storage.from('destinos').upload(caminho, blob, { contentType: 'image/webp' })
    if (error) throw new Error(error.message)
    // miniatura (~480 px) para listas e metas; se falhar, o app usa a foto inteira
    try { await supabase.storage.from('destinos').upload(caminhoDaMiniaturaDoDestino(caminho), await prepararImagem(arquivo, 480), { contentType: 'image/webp' }) } catch { /* sem miniatura */ }
    url = supabase.storage.from('destinos').getPublicUrl(caminho).data.publicUrl
  } else url = await comoDataUrl(blob)
  destinations.update(id, { cover_url: url, cover_source: 'upload', cover_attribution: null })
}

export function usarLinkComoFoto(id: string, link: string) {
  const u = new URL(link.trim())
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('Cole um link que comece com https://')
  destinations.update(id, { cover_url: u.toString(), cover_source: 'link', cover_attribution: null })
}

export const removerFotoDoDestino = (id: string) => destinations.update(id, { cover_url: null, cover_source: 'nenhuma', cover_attribution: null })
