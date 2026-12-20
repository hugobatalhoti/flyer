// Edge Function "enviar-push": chamada por um Database Webhook (INSERT na tabela notifications).
// Procura os aparelhos de quem vai receber o aviso e manda a notificação push (Web Push com chaves VAPID).
// Segredos necessários (Supabase > Edge Functions > Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const { record } = await req.json().catch(() => ({ record: null }))
  if (!record?.to_person) return new Response('sem destinatário', { status: 200 })

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: perfil } = await admin.from('profiles').select('id').eq('person', record.to_person).maybeSingle()
  if (!perfil) return new Response('perfil não encontrado', { status: 200 })
  const { data: aparelhos } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', perfil.id)
  if (!aparelhos?.length) return new Response('nenhum aparelho inscrito', { status: 200 })

  webpush.setVapidDetails('https://hugobatalhoti.com.br/flyer/', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)
  const carga = JSON.stringify({ title: record.title, body: record.message || '', link: record.link || '/', tag: record.id })
  const resultados = await Promise.all(aparelhos.map(async (a) => {
    try {
      await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, carga, { TTL: 60 * 60 * 24 })
      return 'ok'
    } catch (e) {
      // aparelho que desinstalou o app ou revogou a permissão: remove a inscrição
      if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from('push_subscriptions').delete().eq('endpoint', a.endpoint)
      return `erro ${e?.statusCode ?? ''}`
    }
  }))
  return new Response(JSON.stringify(resultados), { headers: { 'Content-Type': 'application/json' } })
})
