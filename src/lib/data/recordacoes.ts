import { prepararImagem } from '../foto'
import type { MemoryPhoto } from '../types'
import { memoryPhotos } from './store'
import { supabase } from './supabase'

const comoDataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) })

const MAIOR = 1600, MINIATURA = 400

/** O caminho da miniatura é o da foto com "-t" antes da extensão (sem coluna nova no banco). */
export const caminhoDaMiniatura = (caminho: string) => caminho.replace(/\.webp$/, '-t.webp')

/** Endereço da miniatura (~400 px) para a grade; sem miniatura (fotos antigas ou modo local), usa a própria foto. */
export function miniaturaDe(f: MemoryPhoto): string {
  if (!supabase || !f.storage_path) return f.url
  return supabase.storage.from('recordacoes').getPublicUrl(caminhoDaMiniatura(f.storage_path)).data.publicUrl
}

/** Já é WebP e cabe em 1600 px: não precisa recomprimir (evita perder qualidade duas vezes). */
async function jaOtimizada(arquivo: File) {
  if (arquivo.type !== 'image/webp') return false
  const bmp = await createImageBitmap(arquivo)
  const cabe = Math.max(bmp.width, bmp.height) <= MAIOR
  bmp.close()
  return cabe
}

/**
 * Adiciona fotos a um livro. Cada imagem vira WebP de até 1600 px (a original, se já estiver assim) mais uma miniatura de ~400 px,
 * e vai para o bucket "recordacoes" do Supabase, ou fica no próprio aparelho no modo local.
 * Devolve quantas deram certo; as que falharem não impedem as outras.
 */
export async function adicionarFotos(memoryId: string, arquivos: File[]): Promise<{ ok: number; falhas: number }> {
  let ok = 0, falhas = 0
  // ordem de entrada = ordem em que foram escolhidas (o seletor entrega por nome de arquivo)
  const ordenados = [...arquivos].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  let ordem = Math.max(-1, ...memoryPhotos.all().filter((f) => f.memory_id === memoryId).map((f) => f.sort_order)) + 1
  for (const arquivo of ordenados) {
    try {
      if (!arquivo.type.startsWith('image/')) throw new Error('não é imagem')
      const blob = (await jaOtimizada(arquivo)) ? arquivo : await prepararImagem(arquivo, MAIOR)
      let url: string, caminho: string | null = null
      if (supabase) {
        caminho = `${memoryId}/${crypto.randomUUID()}.webp`
        const { error } = await supabase.storage.from('recordacoes').upload(caminho, blob, { contentType: 'image/webp' })
        if (error) throw new Error(error.message)
        url = supabase.storage.from('recordacoes').getPublicUrl(caminho).data.publicUrl
        // miniatura: se falhar, a grade usa a foto inteira (não impede a foto de entrar)
        try { await supabase.storage.from('recordacoes').upload(caminhoDaMiniatura(caminho), await prepararImagem(arquivo, MINIATURA), { contentType: 'image/webp' }) } catch { /* sem miniatura */ }
      } else url = await comoDataUrl(blob)
      memoryPhotos.insert({ memory_id: memoryId, url, storage_path: caminho, caption: '', sort_order: ordem++ })
      ok++
    } catch { falhas++ }
  }
  return { ok, falhas }
}

/** Apaga a foto do livro (e os arquivos do bucket, se houver). */
export function removerFotoDoLivro(f: MemoryPhoto) {
  memoryPhotos.remove(f.id)
  if (supabase && f.storage_path) void supabase.storage.from('recordacoes').remove([f.storage_path, caminhoDaMiniatura(f.storage_path)])
}

export const fotosDoLivro = (todas: MemoryPhoto[], memoryId: string) => todas.filter((f) => f.memory_id === memoryId).sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))

/** Foto de capa enviada do aparelho (fica no bucket das recordações, separada das fotos do livro). */
export async function enviarCapa(memoryId: string, arquivo: File): Promise<{ url: string; path: string | null }> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.')
  const blob = await prepararImagem(arquivo, 1200)
  if (!supabase) return { url: await comoDataUrl(blob), path: null }
  const path = `${memoryId}/capa-${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage.from('recordacoes').upload(path, blob, { contentType: 'image/webp' })
  if (error) throw new Error(error.message)
  return { url: supabase.storage.from('recordacoes').getPublicUrl(path).data.publicUrl, path }
}
export function removerCapaEnviada(path: string | null | undefined) {
  if (supabase && path) void supabase.storage.from('recordacoes').remove([path])
}

/** Move uma foto uma posição para cima (-1) ou para baixo (+1) e renumera a ordem do livro inteiro. */
export function moverFoto(todas: MemoryPhoto[], memoryId: string, fotoId: string, passo: -1 | 1) {
  const lista = fotosDoLivro(todas, memoryId)
  const i = lista.findIndex((f) => f.id === fotoId), j = i + passo
  if (i < 0 || j < 0 || j >= lista.length) return
  ;[lista[i], lista[j]] = [lista[j], lista[i]]
  lista.forEach((f, n) => { if (f.sort_order !== n) memoryPhotos.update(f.id, { sort_order: n }) })
}
