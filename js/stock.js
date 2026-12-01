// Stock: la cajera marca los productos que se terminaron. El cliente los ve como "Sin stock".
import { sb, haySesion } from './supabase.js';
import { el } from './dom.js';

const $ = (id) => document.getElementById(id);

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

async function dibujar() {
  const { data, error } = await sb.from('productos').select('id, nombre, categoria, sin_stock').eq('activo', true).order('categoria').order('nombre');
  if (error) return avisar('No se pudieron cargar los productos. Probá de nuevo.');

  $('ayuda').hidden = false;
  $('productos').replaceChildren(...data.map((p) => {
    const casilla = el('input', { type: 'checkbox', checked: p.sin_stock });
    casilla.onchange = async () => {
      const { error: e } = await sb.from('productos').update({ sin_stock: casilla.checked }).eq('id', p.id);
      if (e) {
        casilla.checked = !casilla.checked; // vuelve a como estaba en la base
        avisar(`No se pudo cambiar ${p.nombre}. Probá de nuevo.`);
      } else avisar('');
    };
    return el('li', {}, el('label', { className: 'opcion' },
      el('span', { className: 'texto-opcion' }, p.nombre, el('small', {}, p.categoria)),
      el('span', { className: 'extra' }, 'Sin stock'),
      casilla));
  }));
}

if (!(await haySesion())) avisar('Primero ingresá en la caja (Pedidos) y después volvé a esta página.');
else dibujar();
