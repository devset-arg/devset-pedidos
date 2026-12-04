// Service worker minimo de la pagina del cliente. Solo sirve para mostrar los avisos del pedido
// ("Pago confirmado", "Tu pedido esta listo") y, al tocarlos, volver a la pagina.
// No guarda nada en cache: asi siempre se ve la version nueva de la pagina.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url ?? './';
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const abierta = ventanas.find((v) => v.url === url) ?? ventanas.find((v) => v.url.includes('pedir.html'));
    return abierta ? abierta.focus() : self.clients.openWindow(url);
  })());
});
