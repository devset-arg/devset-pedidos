// Panel de caja: pedidos en vivo, en 3 columnas (Por cobrar, En cocina, Listos).
import { sb, haySesion } from './supabase.js';
import { COLUMNAS, pedidosNuevos, minutosDesde, dondeVa, esRapido, accionesDe, ordenar, paraLosMozos } from './estados.js';
import { linkWhatsApp } from './mesas.js';
import { detalles } from './describir.js';
import { el, pesos, sonar } from './dom.js';

const $ = (id) => document.getElementById(id);

let vistos = null; // numeros de la carga anterior; null = todavia no cargo nunca
let canal = null;
let intervalo = null;
let columnaActiva = 'nuevo'; // la que se ve en el celular
let recien = new Set(); // numeros que entraron en la ultima carga

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

// ---------- Pedidos ----------
async function cargar() {
  await sb.rpc('vencer_pedidos'); // los 'nuevo' sin pagar hace mucho pasan a 'vencido'
  const { data, error } = await sb.from('pedidos')
    .select('numero, estado, items, total, metodo_pago, creado, entrega, cliente, telefono, direccion, costo_envio, mesas(nombre)')
    .in('estado', COLUMNAS.map((c) => c.estado))
    .order('numero');
  if (error) {
    avisar('No se pudieron cargar los pedidos. Si sigue, revisarlos en Supabase > Table Editor > pedidos.');
    return;
  }
  avisar('');
  // Los que acaban de entrar se marcan unos segundos para verlos de reojo.
  recien = new Set([...pedidosNuevos(vistos, data), ...pedidosNuevos(vistos, data, 'pagado')]);
  if (pedidosNuevos(vistos, data).length) {
    sonar();
    columnaActiva = 'nuevo'; // en el celular, salta a "Por cobrar" cuando entra uno
  } else if (pedidosNuevos(vistos, data, 'pagado').length) {
    sonar(); // envio en efectivo: entra directo a "En cocina"
    columnaActiva = 'pagado';
  }
  vistos = new Set(data.map((p) => p.numero));
  dibujar(data);
}

function dibujar(pedidos) {
  const de = (estado) => pedidos.filter((p) => p.estado === estado);

  $('pestanas').replaceChildren(...COLUMNAS.map((col) => {
    const pestana = el('button', {
      role: 'tab',
      ariaSelected: String(col.estado === columnaActiva),
      onclick: () => { columnaActiva = col.estado; dibujar(pedidos); },
    }, `${col.titulo} (${de(col.estado).length})`);
    pestana.dataset.estado = col.estado; // para el color de la pestana elegida
    return pestana;
  }));

  $('tablero').replaceChildren(...COLUMNAS.map((col) => {
    const lista = ordenar(de(col.estado)); // los de entrega rapida, arriba
    const seccion = el('section', { className: 'columna' + (col.estado === columnaActiva ? ' activa' : '') },
      el('h2', {}, `${col.titulo} (${lista.length})`),
      ...(lista.length ? lista.map(tarjeta) : [el('p', { className: 'vacio' }, 'No hay pedidos')]));
    seccion.dataset.estado = col.estado; // para el color del borde de cada columna
    return seccion;
  }));
}

// Cada pedido: de que color es depende de donde viene (en el local o de afuera).
// Lo que llevan los mozos (bebidas, postres) se marca para entregarlo apenas se paga.
function tarjeta(p) {
  const rapido = esRapido(p);
  const mozos = paraLosMozos(p);
  const clases = ['pedido', p.entrega === 'mesa' ? 'local' : 'afuera'];
  if (rapido) clases.push('rapido');
  if (recien.has(p.numero)) clases.push('recien');
  return el('article', { className: clases.join(' ') },
    el('div', { className: 'pedido-cabecera' },
      el('h3', {}, `N° ${p.numero}`),
      el('span', { className: 'origen' }, p.entrega === 'mesa' ? dondeVa(p) : `${dondeVa(p)} · de afuera`)),
    rapido ? el('p', { className: 'marca-rapido' },
      p.estado === 'nuevo' ? 'Entrega rápida: cuando pague, lo llevan los mozos' : 'Entrega rápida: lo llevan los mozos') : '',
    mozos.length ? el('p', { className: 'marca-rapido' },
      `${p.estado === 'nuevo' ? 'Cuando pague, los mozos llevan ya' : 'Los mozos llevan ya'}: `
      + mozos.map((i) => `${i.cantidad} ${i.nombre}${i.sabor ? ` (${i.sabor})` : ''}`).join(', ')) : '',
    el('p', { className: 'meta' },
      el('strong', {}, pesos.format(p.total)),
      `${Number(p.costo_envio) ? ` (con envío ${pesos.format(p.costo_envio)})` : ''}`
      + ` · ${p.metodo_pago}${alCadete(p) ? ' (lo cobra el cadete)' : ''} · hace ${minutosDesde(p.creado)} min`),
    p.cliente ? datosCliente(p) : '',
    el('ul', {}, ...p.items.map(item)),
    el('div', { className: 'acciones' }, ...accionesDe(p).map((a) =>
      el('button', {
        className: a.estado === 'cancelado' ? 'peligro' : 'principal',
        onclick: () => cambiarEstado(p.numero, a.estado),
      }, a.texto))),
  );
}

// Un item del pedido: la cantidad en un cuadradito y al lado el nombre con sus opciones.
function item(i) {
  return el('li', {},
    el('span', { className: 'cant', ariaLabel: `${i.cantidad} de` }, i.cantidad),
    el('div', {},
      el('strong', {}, i.nombre),
      detalles(i).length ? el('span', { className: 'detalle' }, detalles(i).join(' · ')) : ''));
}

// Envio en efectivo: no pasa por "Por cobrar", el cadete cobra al entregar.
const alCadete = (p) => p.entrega === 'envio' && p.metodo_pago === 'efectivo';

// Pedidos por link: a quien se le entrega. El telefono abre WhatsApp para avisarle o pedirle el comprobante.
function datosCliente(p) {
  const wa = linkWhatsApp(p.telefono, `Hola ${p.cliente}, te escribimos por tu pedido N° ${p.numero}.`);
  return el('p', { className: 'cliente' },
    el('strong', {}, p.cliente), ' · ',
    el('a', wa ? { href: wa, target: '_blank', rel: 'noopener' } : { href: 'tel:' + p.telefono }, p.telefono),
    p.direccion ? el('span', { className: 'detalle' }, p.direccion) : '');
}

async function cambiarEstado(numero, estado) {
  if (estado === 'cancelado' && !confirm(`¿Cancelar el pedido N° ${numero}?`)) return;
  const { error } = await sb.from('pedidos').update({ estado }).eq('numero', numero);
  if (error) avisar(`No se pudo cambiar el pedido N° ${numero}. Probá de nuevo.`);
  cargar();
}

// ---------- Tiempo real ----------
// Cualquier cambio en pedidos vuelve a cargar la lista entera: mas simple que ir sumando de a uno.
// Ademas recarga cada 30 s por si se corta el tiempo real.
function conectar() {
  canal = sb.channel('pedidos')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, cargar)
    .subscribe((estado) => {
      $('conexion').textContent = estado === 'SUBSCRIBED' ? 'En vivo' : 'Se actualiza cada 30 s';
    });
  intervalo = setInterval(cargar, 30000);
}

function desconectar() {
  if (canal) sb.removeChannel(canal);
  clearInterval(intervalo);
  canal = null;
  vistos = null;
}

// ---------- Login ----------
function mostrarPanel(logueado) {
  $('login').hidden = logueado;
  $('tablero').hidden = !logueado;
  $('pestanas').hidden = !logueado;
  $('salir').hidden = !logueado;
  if (!logueado) $('conexion').textContent = '';
}

$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $('email').value, password: $('clave').value });
  $('clave').value = '';
  if (error) return avisar('Email o contraseña incorrectos.');
  avisar('');
  iniciar();
});

$('salir').onclick = async () => {
  desconectar();
  await sb.auth.signOut();
  mostrarPanel(false);
};

async function iniciar() {
  if (!(await haySesion())) return mostrarPanel(false);
  mostrarPanel(true);
  await cargar();
  conectar();
}

iniciar();
