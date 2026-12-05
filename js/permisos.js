// Que paginas ve cada usuario del local. El dueno ve todas; a los demas se las elige en usuarios.html.
// La navegacion de arriba se arma con lo permitido, y si entra a una pagina que no le toca, se tapa.
// Esto ordena las pantallas. El candado esta en la base (db/cambios/13): aunque alguien use la API
// a mano, Supabase le rechaza lo que no le toca (por ejemplo, la cocina no puede leer las ventas).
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

// Lo ultimo que dijo la base para este usuario, guardado en la pestaña: asi al cambiar de pagina
// los botones salen al instante (sin esperar a la base) y nunca se ven los de otra persona.
const CLAVE = 'permisos';
async function emailActual() {
  const { data } = (await sb.auth?.getSession?.()) ?? {};
  return data?.session?.user?.email ?? null;
}
function guardadas(email) {
  try {
    const g = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null');
    return g && email && g.email === email ? g.paginas : null;
  } catch { return null; }
}
export const olvidarPermisos = () => sessionStorage.removeItem(CLAVE);

// Sin la migracion 12 (no existe mis_paginas): todas menos Usuarios, como antes.
export async function misPaginas() {
  const { data, error } = await sb.rpc('mis_paginas');
  const paginas = error || !Array.isArray(data) ? PAGINAS.filter((p) => p.clave !== 'usuarios').map((p) => p.clave) : data;
  const email = await emailActual();
  if (email) sessionStorage.setItem(CLAVE, JSON.stringify({ email, paginas }));
  return paginas;
}

export const primeraPagina = (paginas) => PAGINAS.find((p) => paginas.includes(p.clave));

// Arma la navegacion y devuelve true si esta pagina le toca. Si no, tapa el contenido con un aviso.
// La navegacion arranca vacia en el HTML: solo aparecen los botones que le tocan.
function dibujarNavegacion(paginas, clave) {
  document.querySelector('.navegacion').replaceChildren(...PAGINAS.filter((p) => paginas.includes(p.clave)).map((p) => {
    const link = el('a', { href: p.archivo }, p.nombre);
    if (p.clave === clave) link.setAttribute('aria-current', 'page');
    return link;
  }));
}

export async function aplicarPermisos(clave) {
  const antes = guardadas(await emailActual());
  if (antes) dibujarNavegacion(antes, clave); // al instante; abajo se confirma con la base
  const paginas = await misPaginas();
  dibujarNavegacion(paginas, clave);
  if (paginas.includes(clave)) return true;
  const suya = primeraPagina(paginas);
  document.querySelector('main').replaceChildren(el('p', { className: 'aviso' },
    'Tu usuario no tiene esta página. ',
    suya ? el('a', { href: suya.archivo }, `Ir a ${suya.nombre}`) : 'Pedile al dueño que te dé acceso.'));
  return false;
}
