import { profiles } from './data/store'
import { supabase } from './data/supabase'

const comoDataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) })

/** Abre a imagem (JPG, PNG, WebP...) ou explica por que não deu. */
export async function abrirImagem(arquivo: Blob): Promise<ImageBitmap> {
  try { return await createImageBitmap(arquivo) } catch { throw new Error('Não consegui abrir essa imagem. Use uma foto em JPG, PNG ou WebP.') }
}

/** Reduz uma imagem (mantendo a proporção) para no máximo `lado` px no maior lado, em JPEG. */
export async function reduzir(arquivo: Blob, lado: number, qualidade = 0.88): Promise<Blob> {
  const bmp = await abrirImagem(arquivo)
  const f = Math.min(1, lado / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * f); c.height = Math.round(bmp.height * f)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('Não consegui processar a imagem.'))), 'image/jpeg', qualidade))
}

const nomeDoArquivo = (url?: string | null) => url?.split('/avatars/')[1]?.split('?')[0]
/** Caminho da foto original (sem recorte) guardada ao lado do recorte, para poder reenquadrar depois. */
export const urlDoOriginal = (avatarUrl?: string | null) => (avatarUrl && !avatarUrl.startsWith('data:') ? avatarUrl.replace(/\.jpg(\?.*)?$/, '-orig.jpg') : null)
const chaveLocal = (id: string) => `flyer:avatar-original:${id}`

/** Busca a foto original para reenquadrar (cai no recorte atual se for uma foto antiga, sem original). */
export async function buscarOriginal(perfilId: string, avatarUrl: string): Promise<Blob> {
  if (avatarUrl.startsWith('data:')) { const o = localStorage.getItem(chaveLocal(perfilId)); return (await fetch(o ?? avatarUrl)).blob() }
  const orig = urlDoOriginal(avatarUrl)
  if (orig) { const r = await fetch(orig).catch(() => null); if (r?.ok) return r.blob() }
  return (await fetch(avatarUrl)).blob()
}

/**
 * Guarda a foto de perfil já enquadrada (`recorte`) dentro do próprio perfil, como imagem pequena (320 px, cerca de 20 KB).
 * Assim a foto vai junto com a linha do perfil que os DOIS leem (a Cecília vê a do Hugo e o Hugo vê a da Cecília), sem depender de
 * arquivo em bucket, de link público, de permissão de leitura ou de cache. A original reduzida fica neste aparelho, só para reenquadrar.
 */
export async function salvarFotoDePerfil(perfilId: string, recorte: Blob, original: Blob): Promise<void> {
  const url = await comoDataUrl(await reduzir(recorte, 320, 0.86))
  try { localStorage.setItem(chaveLocal(perfilId), await comoDataUrl(original)) } catch { /* sem espaço: só não reenquadra do zero */ }
  const antigo = supabase ? nomeDoArquivo(profiles.all().find((p) => p.id === perfilId)?.avatar_url) : null
  profiles.update(perfilId, { avatar_url: url })
  // limpa o arquivo da versão antiga (que guardava a foto no bucket), se ainda existir
  if (supabase && antigo) void supabase.storage.from('avatars').remove([antigo, antigo.replace(/\.jpg$/, '-orig.jpg')]).catch(() => {})
}
