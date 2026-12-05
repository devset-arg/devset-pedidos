// Usuarios: el dueno elige que paginas ve cada cuenta del local (tabla permisos, db/cambios/12).
// Las cuentas se crean en Supabase; aca solo se dice que ve cada email.
import { sb, haySesion } from './supabase.js';
import { aplicarPermisos, PAGINAS } from './permisos.js';
import { el } from './dom.js';

const $ = (id) => document.getElementById(id);
const ELEGIBLES = PAGINAS.filter((p) => p.clave !== 'usuarios'); // "Usuarios" es solo del dueno

// Para no tildar de a una: lo comun de cada puesto. Despues se puede cambiar.
const PERFILES = [
  { nombre: 'Caja', paginas: ['pedidos', 'stock'] },
  { nombre: 'Cocina', paginas: ['cocina'] },
  { nombre: 'Encargado', paginas: ['pedidos', 'cocina', 'stock', 'menu', 'ventas', 'qr'] },
];

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

// Una ficha por pagina, con casilla. alCambiar recibe la lista marcada.
function fichas(marcadas, alCambiar) {
  return ELEGIBLES.map((p) => {
    const casilla = el('input', { type: 'checkbox', value: p.clave, checked: marcadas.includes(p.clave) });
    if (alCambiar) casilla.onchange = alCambiar;
    return el('label', { className: 'chip' }, casilla, el('span', {}, p.nombre));
  });
}
const marcadasEn = (contenedor) => [...contenedor.querySelectorAll('input:checked')].map((c) => c.value);

function marcarNuevo(paginas) {
  $('paginas-nuevo').replaceChildren(...fichas(paginas));
}

async function guardar(email, paginas) {
  if (!paginas.length) return 'Marcá al menos una página.';
  const { error } = await sb.from('permisos').upsert({ email: email.trim().toLowerCase(), paginas });
  return error ? 'No se pudo guardar. Probá de nuevo.' : '';
}

async function dibujar() {
  const { data, error } = await sb.from('permisos').select('email, paginas').order('email');
  if (error) return avisar('Falta correr db/cambios/12-usuarios-y-piezas.sql en Supabase.');
  $('contenido').hidden = false;
  $('lista').replaceChildren(...(data.length ? data.map((u) => {
    const chips = el('div', { className: 'chips' });
    chips.replaceChildren(...fichas(u.paginas, async () => {
      const problema = await guardar(u.email, marcadasEn(chips));
      avisar(problema || `Guardado: ${u.email}`);
      if (problema) dibujar();
    }));
    return el('li', { className: 'tarjeta' },
      el('div', { className: 'usuario-cabecera' },
        el('strong', {}, u.email),
        el('button', {
          type: 'button', className: 'peligro',
          onclick: async () => {
            if (!confirm(`¿Sacar a ${u.email} de la lista? Va a ver todo menos Usuarios. Para que no entre más, borrá su cuenta en Supabase.`)) return;
            const { error: e } = await sb.from('permisos').delete().eq('email', u.email);
            avisar(e ? 'No se pudo sacar. Probá de nuevo.' : '');
            dibujar();
          },
        }, 'Sacar')),
      chips);
  }) : [el('li', { className: 'vacio' }, 'Todavía no elegiste páginas para nadie: todas las cuentas ven todo.')]));
}

$('perfiles').replaceChildren(...PERFILES.map((perfil) =>
  el('button', { type: 'button', onclick: () => marcarNuevo(perfil.paginas) }, perfil.nombre)));
marcarNuevo(PERFILES[0].paginas);

$('nuevo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const problema = await guardar($('email').value, marcadasEn($('paginas-nuevo')));
  if (problema) return avisar(problema);
  avisar(`Guardado: ${$('email').value.trim().toLowerCase()}. Ve los cambios la próxima vez que abra una página.`);
  $('email').value = '';
  dibujar();
});

if (!(await haySesion())) avisar('Primero ingresá en la caja (Pedidos) con la cuenta del dueño y después volvé a esta página.');
else if (await aplicarPermisos('usuarios')) dibujar();
