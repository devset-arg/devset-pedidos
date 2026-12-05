// Que paginas ve cada usuario del local. El dueno ve todas; a los demas se las elige en usuarios.html.
// La navegacion de arriba se arma con lo permitido, y si entra a una pagina que no le toca, se tapa.
// Ojo: esto ordena las pantallas, no es un candado de la base (un usuario logueado sigue pudiendo
// leer los pedidos si usa la API a mano).
import { sb } from './supabase.js';
import { el } from './dom.js';

export const PAGINAS = [
  { clave: 'pedidos', archivo: 'caja.html', nombre: 'Pedidos' },
  { clave: 'cocina', archivo: 'cocina.html', nombre: 'Cocina' },
  { clave: 'stock', archivo: 'stock.html', nombre: 'Stock' },
  { clave: 'menu', archivo: 'menu.html', nombre: 'Menú' },
  { clave: 'ventas', archivo: 'ventas.html', nombre: 'Ventas' },
  { clave: 'qr', archivo: 'qr.html', nombre: 'QR de mesas' },
  { clave: 'usuarios', archivo: 'usuarios.html', nombre: 'Usuarios' },
];

// Sin la migracion 12 (no existe mis_paginas): todas menos Usuarios, como antes.
export async function misPaginas() {
  const { data, error } = await sb.rpc('mis_paginas');
  if (error || !Array.isArray(data)) return PAGINAS.filter((p) => p.clave !== 'usuarios').map((p) => p.clave);
  return data;
}

export const primeraPagina = (paginas) => PAGINAS.find((p) => paginas.includes(p.clave));

// Arma la navegacion y devuelve true si esta pagina le toca. Si no, tapa el contenido con un aviso.
export async function aplicarPermisos(clave) {
  const paginas = await misPaginas();
  const nav = document.querySelector('.navegacion');
  nav.replaceChildren(...PAGINAS.filter((p) => paginas.includes(p.clave)).map((p) => {
    const link = el('a', { href: p.archivo }, p.nombre);
    if (p.clave === clave) link.setAttribute('aria-current', 'page');
    return link;
  }));
  if (paginas.includes(clave)) return true;
  const suya = primeraPagina(paginas);
  document.querySelector('main').replaceChildren(el('p', { className: 'aviso' },
    'Tu usuario no tiene esta página. ',
    suya ? el('a', { href: suya.archivo }, `Ir a ${suya.nombre}`) : 'Pedile al dueño que te dé acceso.'));
  return false;
}
