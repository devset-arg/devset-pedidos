// Link que va dentro del QR de cada mesa. Se arma a partir de donde esta publicada la pagina,
// asi en GitHub Pages los QR apuntan solos a GitHub Pages (no hay URL anotada en ningun lado).
export function linkMesa(paginaActual, codigo) {
  const url = new URL('pedir.html', paginaActual);
  url.search = '';
  url.searchParams.set('mesa', codigo);
  return url.href;
}

// Link para abrir un chat de WhatsApp. Acepta el celular como lo escribe la gente en Argentina:
// "381 555-1234" (10 numeros, con codigo de area) se completa con 549. Si no se entiende, devuelve ''.
// web = true: abre directo WhatsApp Web (en la compu de la caja), sin la pagina intermedia de wa.me.
export function linkWhatsApp(telefono, texto = '', web = false) {
  let numero = String(telefono ?? '').replace(/\D/g, '');
  if (numero.length === 10) numero = '549' + numero;
  if (numero.length < 11 || numero.length > 15) return '';
  const mensaje = texto ? encodeURIComponent(texto) : '';
  if (web) return `https://web.whatsapp.com/send?phone=${numero}` + (mensaje ? `&text=${mensaje}` : '');
  return `https://wa.me/${numero}` + (mensaje ? `?text=${mensaje}` : '');
}

// Un QR que apunta a localhost no abre en el celular de un cliente.
export function esLocal(paginaActual) {
  return ['localhost', '127.0.0.1'].includes(new URL(paginaActual).hostname);
}
