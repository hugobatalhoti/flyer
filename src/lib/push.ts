import { supabase } from './data/supabase'

const CHAVE_PUBLICA = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

/**
 * Estado do aviso no aparelho:
 *  indisponivel  modo local (sem login) ou navegador sem suporte a push
 *  instalar      iPhone/iPad fora do app instalado: o push só funciona com "Adicionar à Tela de Início" (iOS 16.4+)
 *  pedir         ainda não foi pedida a permissão
 *  ativo         permissão dada e aparelho inscrito
 *  negado        o usuário bloqueou nas configurações do aparelho
 */
export type EstadoPush = 'indisponivel' | 'instalar' | 'pedir' | 'ativo' | 'negado'

const ehIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const instalado = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function estadoPush(): EstadoPush {
  if (!supabase || !CHAVE_PUBLICA) return 'indisponivel'
  if (ehIos() && !instalado()) return 'instalar'
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return 'indisponivel'
  if (Notification.permission === 'denied') return 'negado'
  return Notification.permission === 'granted' ? 'ativo' : 'pedir'
}

const paraBytes = (b64: string) => {
  const p = '='.repeat((4 - (b64.length % 4)) % 4), s = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}
const paraB64 = (buf: ArrayBuffer | null) => (buf ? btoa(String.fromCharCode(...new Uint8Array(buf))) : '')

/** Inscreve este aparelho no push e guarda a inscrição da pessoa logada (uma linha por aparelho). */
export async function inscreverPush(): Promise<boolean> {
  if (!supabase || !CHAVE_PUBLICA || !('serviceWorker' in navigator) || Notification.permission !== 'granted') return false
  const { data } = await supabase.auth.getUser()
  if (!data.user) return false
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: paraBytes(CHAVE_PUBLICA) }))
  const { error } = await supabase.from('push_subscriptions').upsert({ endpoint: sub.endpoint, user_id: data.user.id, p256dh: paraB64(sub.getKey('p256dh')), auth: paraB64(sub.getKey('auth')), user_agent: navigator.userAgent.slice(0, 200) }, { onConflict: 'endpoint' })
  return !error
}

/** Chamado por um toque no botão "Ativar notificações" (o iOS exige um gesto do usuário). */
export async function ativarNotificacoes(): Promise<EstadoPush> {
  if (estadoPush() === 'pedir') await Notification.requestPermission()
  await inscreverPush().catch(() => false)
  localStorage.setItem('flyer:push-oferta', '1')
  return estadoPush()
}

export const ofertaJaVista = () => localStorage.getItem('flyer:push-oferta') === '1'
export const marcarOfertaVista = () => localStorage.setItem('flyer:push-oferta', '1')
