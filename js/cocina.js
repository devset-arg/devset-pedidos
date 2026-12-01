// Pantalla de cocina: solo los pedidos cobrados (estado 'pagado'), en letra grande.
// El login se hace en caja.html (la sesion es la misma). Pensada para una tablet en la cocina.
import { sb, haySesion } from './supabase.js';
import { pedidosNuevos, minutosDesde, dondeVa } from './estados.js';
import { detalles } from './describir.js';
import { el, sonar } from './dom.js';

const $ = (id) => document.getElementById(id);
let vistos = null; // numeros de la carga anterior; null = todavia no cargo nunca

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

async function cargar() {
  const { data, error } = await sb.from('pedidos')
    .select('numero, estado, items, creado, entrega, mesas(nombre)')
    .eq('estado', 'pagado')
    .order('numero'); // el mas viejo primero: es el que se prepara antes
  if (error) return avisar('No se pudieron cargar los pedidos. Preguntá en caja qué hay que preparar.');
  avisar('');
  if (pedidosNuevos(vistos, data, 'pagado').length) sonar();
  vistos = new Set(data.map((p) => p.numero));

  $('pedidos').replaceChildren(...(data.length ? data.map(tarjeta) : [el('p', { className: 'vacio' }, 'No hay nada para preparar')]));
}

function tarjeta(p) {
  return el('article', { className: 'pedido' },
    el('div', { className: 'pedido-cabecera' },
      el('h2', {}, `N° ${p.numero}`),
      el('span', { className: 'mesa' }, dondeVa(p))),
    el('p', { className: 'meta' }, `Pedido hace ${minutosDesde(p.creado)} min`),
    el('ul', {}, ...p.items.map((i) => el('li', {},
      el('strong', {}, `${i.cantidad} x ${i.nombre}`),
      detalles(i).length ? el('span', { className: 'detalle' }, detalles(i).join(' · ')) : ''))),
    el('button', { className: 'principal', onclick: () => listo(p.numero) }, 'Listo'));
}

async function listo(numero) {
  const { error } = await sb.from('pedidos').update({ estado: 'listo' }).eq('numero', numero);
  if (error) avisar(`No se pudo marcar el N° ${numero}. Probá de nuevo.`);
  cargar();
}

// Igual que la caja: tiempo real y, por las dudas, recarga cada 30 s.
async function iniciar() {
  if (!(await haySesion())) return avisar('Primero ingresá en la caja (Pedidos) y después volvé a esta página.');
  await cargar();
  sb.channel('cocina')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, cargar)
    .subscribe((estado) => {
      $('conexion').textContent = estado === 'SUBSCRIBED' ? 'En vivo' : 'Se actualiza cada 30 s';
    });
  setInterval(cargar, 30000);
}

iniciar();
