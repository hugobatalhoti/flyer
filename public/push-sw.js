/* Parte do service worker que cuida das notificações push (carregada pelo sw.js gerado pelo PWA). */
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { body: event.data ? event.data.text() : '' } }
  event.waitUntil(self.registration.showNotification(d.title || 'Flyer', {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: d.tag || undefined,
    data: { link: d.link || '/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const alvo = new URL('#' + (event.notification.data && event.notification.data.link || '/'), self.registration.scope).href
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
    for (const j of janelas) { if ('focus' in j) { if ('navigate' in j) j.navigate(alvo).catch(() => {}); return j.focus() } }
    return self.clients.openWindow(alvo)
  }))
})
