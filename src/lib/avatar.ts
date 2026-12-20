import { profiles } from './data/store'
import { supabase } from './data/supabase'

/** Reduz a imagem no navegador para um quadrado de 256 px (JPEG). */
export async function reduzirImagem(arquivo: File, lado = 256): Promise<Blob> {
  const bmp = await createImageBitmap(arquivo).catch(() => { throw new Error('Não consegui abrir essa imagem. Use uma foto em JPG, PNG ou WebP.') })
  const c = document.createElement('canvas')
  c.width = c.height = lado
  const corte = Math.min(bmp.width, bmp.height)
  c.getContext('2d')!.drawImage(bmp, (bmp.width - corte) / 2, (bmp.height - corte) / 2, corte, corte, 0, 0, lado, lado)
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('Não consegui processar a imagem.'))), 'image/jpeg', 0.85))
}

const comoDataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) })

/** Guarda a foto de perfil: no Supabase Storage (bucket "avatars") ou, no modo local, no próprio aparelho. */
export async function salvarFotoDePerfil(perfilId: string, arquivo: File): Promise<void> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.')
  const blob = await reduzirImagem(arquivo)
  let url: string
  if (supabase) {
    // Nome novo a cada envio: o upload com "upsert" exigiria permissão de leitura no bucket, e assim também some o cache da foto antiga.
    const caminho = `${perfilId}-${Date.now()}.jpg`
    const { error } = await supabase.storage.from('avatars').upload(caminho, blob, { contentType: 'image/jpeg' })
    if (error) throw new Error(error.message)
    url = supabase.storage.from('avatars').getPublicUrl(caminho).data.publicUrl
    // apaga a foto anterior (se falhar, só sobra um arquivo antigo)
    const antigo = profiles.all().find((p) => p.id === perfilId)?.avatar_url?.split('/avatars/')[1]?.split('?')[0]
    if (antigo) void supabase.storage.from('avatars').remove([antigo]).catch(() => {})
  } else url = await comoDataUrl(blob)
  profiles.update(perfilId, { avatar_url: url })
}
