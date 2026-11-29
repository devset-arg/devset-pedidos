import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { agregar, quitarLinea, total, armarItems } from './carrito.js';
import { el, pesos } from './dom.js';

const API = SUPABASE_URL + '/rest/v1';
const $ = (id) => document.getElementById(id);

const codigoMesa = new URLSearchParams(location.search).get('mesa');
let productos = [];
let carrito = [];
let alias = '';
let elegido = null; // producto abierto en la ventana de opciones

// Llama a Supabase. Si falla, tira un error con el mensaje que manda la base.
async function api(ruta, opciones = {}) {
  const r = await fetch(API + ruta, {
    ...opciones,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
  });
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error(datos?.message || 'Error de conexión');
  return datos;
}

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

function mostrar(seccion) {
  for (const id of ['menu', 'carrito', 'listo']) $(id).hidden = id !== seccion;
  $('barra').hidden = seccion !== 'menu' || carrito.length === 0;
  scrollTo(0, 0);
}

// ---------- Menu ----------
function dibujarMenu() {
  $('productos').replaceChildren(...productos.map((p) => el('li', { className: 'producto' },
    p.foto_url ? el('img', { src: p.foto_url, alt: p.nombre, loading: 'lazy', width: 96, height: 96 }) : '',
    el('div', {},
      el('h2', {}, p.nombre),
      el('p', {}, p.descripcion),
      el('p', { className: 'precio' }, pesos.format(p.precio)),
    ),
    el('button', { onclick: () => abrirOpciones(p), ariaLabel: 'Agregar ' + p.nombre }, 'Agregar'),
  )));
}

function abrirOpciones(producto) {
  elegido = producto;
  $('op-nombre').textContent = producto.nombre;
  $('op-cantidad').value = 1;

  const casillas = (lista, texto, nombre) => lista.map((valor) =>
    el('label', {}, el('input', { type: 'checkbox', name: nombre, value: valor }), ' ', texto(valor)));

  $('op-quitar').hidden = producto.ingredientes.length === 0;
  $('op-quitar').replaceChildren(el('legend', {}, 'Sin...'),
    ...casillas(producto.ingredientes, (i) => i, 'quitar'));

  $('op-extras').hidden = producto.extras.length === 0;
  $('op-extras').replaceChildren(el('legend', {}, 'Extras'),
    ...casillas(producto.extras.map((e) => e.nombre),
      (n) => `${n} (+${pesos.format(producto.extras.find((e) => e.nombre === n).precio)})`, 'extra'));

  $('opciones').showModal();
}

$('opciones').addEventListener('close', () => {
  if ($('opciones').returnValue !== 'agregar') return;
  const marcados = (nombre) => [...document.querySelectorAll(`#opciones input[name=${nombre}]:checked`)].map((c) => c.value);
  try {
    carrito = agregar(carrito, elegido, Number($('op-cantidad').value), marcados('quitar'), marcados('extra'));
    dibujarCarrito();
    mostrar('menu');
  } catch (e) {
    avisar(e.message);
  }
});

// ---------- Carrito ----------
function dibujarCarrito() {
  $('lineas').replaceChildren(...carrito.map((l, i) => el('li', {},
    el('div', {},
      el('strong', {}, `${l.cantidad} x ${l.nombre}`),
      l.quitar.length ? el('p', {}, 'Sin ' + l.quitar.join(', ')) : '',
      l.extras.length ? el('p', {}, 'Con ' + l.extras.join(', ')) : '',
    ),
    el('span', {}, pesos.format(l.subtotal)),
    el('button', {
      ariaLabel: 'Quitar ' + l.nombre,
      onclick: () => {
        carrito = quitarLinea(carrito, i);
        dibujarCarrito();
        if (carrito.length === 0) mostrar('menu');
      },
    }, 'Quitar'),
  )));
  $('total').textContent = pesos.format(total(carrito));
  $('total-barra').textContent = pesos.format(total(carrito));
  $('cantidad').textContent = carrito.reduce((s, l) => s + l.cantidad, 0);
}

const metodoPago = () => document.querySelector('input[name=pago]:checked').value;

document.querySelectorAll('input[name=pago]').forEach((r) => r.addEventListener('change', () => {
  $('dato-alias').hidden = metodoPago() !== 'transferencia';
}));

$('ver-carrito').onclick = () => { avisar(''); mostrar('carrito'); };
$('seguir').onclick = () => mostrar('menu');

$('confirmar').onclick = async () => {
  $('confirmar').disabled = true; // evita mandar el pedido dos veces
  avisar('');
  try {
    const numero = await api('/rpc/crear_pedido', {
      method: 'POST',
      body: JSON.stringify({ p_codigo_mesa: codigoMesa, p_items: armarItems(carrito), p_metodo_pago: metodoPago() }),
    });
    $('numero').textContent = numero;
    $('instrucciones').textContent = metodoPago() === 'transferencia'
      ? `Transferí ${pesos.format(total(carrito))} al alias ${alias} y mostrá el comprobante en caja con tu número. Tu pedido se prepara cuando se confirma el pago.`
      : `Acercate a la caja, decí tu número y pagá ${pesos.format(total(carrito))}. Tu pedido se prepara cuando se paga.`;
    carrito = [];
    mostrar('listo');
  } catch (e) {
    avisar(`No se pudo enviar el pedido: ${e.message}. Si sigue fallando, pedí en caja.`);
  } finally {
    $('confirmar').disabled = false;
  }
};

// ---------- Inicio ----------
async function iniciar() {
  if (!codigoMesa) {
    $('cargando').hidden = true;
    avisar('Este QR no es válido. Pedí en caja.');
    return;
  }
  try {
    [productos, [{ valor: alias } = { valor: '' }]] = await Promise.all([
      api('/productos?select=*&order=id'),
      api('/config?select=valor&clave=eq.alias_transferencia'),
    ]);
    $('alias').textContent = alias;
    $('cargando').hidden = true;
    dibujarMenu();
  } catch {
    $('cargando').hidden = true;
    avisar('No pudimos cargar el menú. Pedí en caja.');
  }
}

iniciar();
