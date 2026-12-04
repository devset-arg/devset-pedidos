// Avisos en el celular del cliente cuando cambia su pedido (pago confirmado, listo, cancelado).
// Es una notificacion del sistema: le llega aunque este usando otra app, mientras la pagina siga abierta.
// Con el navegador cerrado no llega: para eso haria falta un servidor que mande Web Push.
// En iPhone solo funciona si la pagina esta agregada a la pantalla de inicio (asi lo maneja Apple).

const soporta = 'Notification' in window && 'serviceWorker' in navigator && window.isSecureContext;

// 'activos', 'bloqueados', 'se-puede' (todavia no eligio) o 'no' (este navegador no tiene avisos).
export function estadoAvisos() {
  if (!soporta) return 'no';
  return { granted: 'activos', denied: 'bloqueados' }[Notification.permission] ?? 'se-puede';
}

// El service worker (sw.js) es el que muestra la notificacion: en Android es la unica forma.
export function prepararAvisos() {
  if (soporta) navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Hay que llamarlo desde un toque del cliente: el navegador no deja pedir permiso solo.
export async function pedirPermiso() {
  return soporta && (await Notification.requestPermission()) === 'granted';
}

export async function notificar({ titulo, texto }, numero) {
  if (estadoAvisos() !== 'activos') return;
  const registro = await navigator.serviceWorker.ready;
  await registro.showNotification(titulo, {
    body: texto,
    tag: `pedido-${numero}`, // un aviso nuevo reemplaza al anterior del mismo pedido
    renotify: true, // ...pero igual suena y vibra
    vibrate: [300, 100, 300],
    data: { url: location.href },
  });
}
