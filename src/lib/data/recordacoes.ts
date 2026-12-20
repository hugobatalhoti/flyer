import { prepararImagem } from '../foto'
import type { MemoryPhoto } from '../types'
import { memoryPhotos } from './store'
import { supabase } from './supabase'

const comoDataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) })

/**
 * Adiciona fotos a um livro. Cada imagem é reduzida para ~1600 px em WebP (boa qualidade para o álbum)
 * e vai para o bucket "recordacoes" do Supabase, ou fica no próprio aparelho no modo local.
 * Devolve quantas deram certo; as que falharem não impedem as outras.
 */
export async function adicionarFotos(memoryId: string, arquivos: File[]): Promise<{ ok: number; falhas: number }> {
  let ok = 0, falhas = 0
  let ordem = Math.max(-1, ...memoryPhotos.all().filter((f) => f.memory_id === memoryId).map((f) => f.sort_order)) + 1
  for (const arquivo of arquivos) {
    try {
      if (!arquivo.type.startsWith('image/')) throw new Error('não é imagem')
      const blob = await prepararImagem(arquivo, 1600)
      let url: string, caminho: string | null = null
      if (supabase) {
        caminho = `${memoryId}/${crypto.randomUUID()}.webp`
        const { error } = await supabase.storage.from('recordacoes').upload(caminho, blob, { contentType: 'image/webp' })
        if (error) throw new Error(error.message)
        url = supabase.storage.from('recordacoes').getPublicUrl(caminho).data.publicUrl
      } else url = await comoDataUrl(blob)
      memoryPhotos.insert({ memory_id: memoryId, url, storage_path: caminho, caption: '', sort_order: ordem++ })
      ok++
    } catch { falhas++ }
  }
  return { ok, falhas }
}

/** Apaga a foto do livro (e o arquivo do bucket, se houver). */
export function removerFotoDoLivro(f: MemoryPhoto) {
  memoryPhotos.remove(f.id)
  if (supabase && f.storage_path) void supabase.storage.from('recordacoes').remove([f.storage_path])
}

export const fotosDoLivro = (todas: MemoryPhoto[], memoryId: string) => todas.filter((f) => f.memory_id === memoryId).sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
