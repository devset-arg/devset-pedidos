// Panel de caja. Usa la libreria oficial de Supabase porque maneja sola el login,
// la renovacion de la sesion y el tiempo real. Version fija (2) para que no cambie sola.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { COLUMNAS, ACCIONES, pedidosNuevos, describirItem, minutosDesde } from './estados.js';
import { el, pesos } from './dom.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);

let vistos = null; // numeros de la carga anterior; null = todavia no cargo nunca
let canal = null;
let intervalo = null;

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

// Pitido corto con el parlante, sin archivos de audio.
function sonar() {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  osc.frequency.value = 880;
  osc.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.3);
  osc.onended = () => ctx.close();
}

// ---------- Pedidos ----------
async function cargar() {
  await sb.rpc('vencer_pedidos'); // los 'nuevo' sin pagar hace mucho pasan a 'vencido'
  const { data, error } = await sb.from('pedidos')
    .select('numero, estado, items, total, metodo_pago, creado, mesas(nombre)')
    .in('estado', COLUMNAS.map((c) => c.estado))
    .order('numero');
  if (error) {
    avisar('No se pudieron cargar los pedidos. Si sigue, revisarlos en Supabase > Table Editor > pedidos.');
    return;
  }
  avisar('');
  if (pedidosNuevos(vistos, data).length) sonar();
  vistos = new Set(data.map((p) => p.numero));
  dibujar(data);
}

function dibujar(pedidos) {
  $('tablero').replaceChildren(...COLUMNAS.map((col) => {
    const deEsta = pedidos.filter((p) => p.estado === col.estado);
    return el('section', { className: 'columna' },
      el('h2', {}, `${col.titulo} (${deEsta.length})`),
      ...deEsta.map(tarjeta));
  }));
}

function tarjeta(p) {
  return el('article', { className: 'pedido' },
    el('h3', {}, `N° ${p.numero}`, el('span', {}, ` ${p.mesas.nombre}`)),
    el('p', { className: 'detalle' }, `${pesos.format(p.total)} - ${p.metodo_pago} - hace ${minutosDesde(p.creado)} min`),
    el('ul', {}, ...p.items.map((i) => el('li', {}, describirItem(i)))),
    el('div', { className: 'acciones' }, ...ACCIONES[p.estado].map((a) =>
      el('button', {
        className: a.estado === 'cancelado' ? '' : 'principal',
        onclick: () => cambiarEstado(p.numero, a.estado),
      }, a.texto))),
  );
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
      $('conexion').textContent = estado === 'SUBSCRIBED' ? 'En vivo' : 'Sin tiempo real (se actualiza cada 30 s)';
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
  const { data } = await sb.auth.getSession();
  if (!data.session) return mostrarPanel(false);
  mostrarPanel(true);
  await cargar();
  conectar();
}

iniciar();
