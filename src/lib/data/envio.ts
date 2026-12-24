import type { supabase } from './supabase'

/**
 * Envios que o app faz sozinho, sem ninguém pedir. Regra: NUNCA trocam algo que já está no servidor, principalmente fotos.
 * - `criar`: destino criado para uma viagem que não tinha; se a linha já existe, não mexe nela.
 * - `completarCapa`: foto automática; só entra se o destino ainda não tem foto nem escolha registrada.
 */
export type ModoAutomatico = 'criar' | 'completarCapa'

export async function enviarSemTrocar(cli: NonNullable<typeof supabase>, tabela: string, linha: Record<string, unknown>, modo: ModoAutomatico) {
  if (modo === 'criar') return cli.from(tabela).upsert(linha, { ignoreDuplicates: true })
  const { cover_url, cover_source, cover_attribution } = linha
  return cli.from(tabela).update({ cover_url, cover_source, cover_attribution }).eq('id', linha.id as string).is('cover_url', null).is('cover_source', null)
}
