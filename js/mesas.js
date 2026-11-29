// Link que va dentro del QR de cada mesa. Se arma a partir de donde esta publicada la pagina,
// asi en GitHub Pages los QR apuntan solos a GitHub Pages (no hay URL anotada en ningun lado).
export function linkMesa(paginaActual, codigo) {
  const url = new URL('pedir.html', paginaActual);
  url.search = '';
  url.searchParams.set('mesa', codigo);
  return url.href;
}

// Un QR que apunta a localhost no abre en el celular de un cliente.
export function esLocal(paginaActual) {
  return ['localhost', '127.0.0.1'].includes(new URL(paginaActual).hostname);
}
