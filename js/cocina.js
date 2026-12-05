// Pantalla de cocina: solo los pedidos cobrados (estado 'pagado'), en letra grande.
// El login se hace en caja.html (la sesion es la misma). Pensada para una tablet en la cocina.
import { sb, haySesion } from './supabase.js';
import { aplicarPermisos } from './permisos.js';
import { pedidosNuevos, minutosDesde, dondeVa, completarSinCocina } from './estados.js';
import { el, sonar, eleccion } from './dom.js';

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
  // Bebidas y postres (listos para entregar) no se preparan aca, aunque el pedido sea viejo.
  const listos = await sb.from('productos').select('id').eq('listo_para_entregar', true);
  const pedidos = completarSinCocina(data, new Set((listos.data ?? []).map((p) => p.id)));
  if (pedidosNuevos(vistos, data, 'pagado').length) sonar();
  vistos = new Set(data.map((p) => p.numero));

  $('pedidos').replaceChildren(...(pedidos.length ? pedidos.map(tarjeta) : [el('p', { className: 'vacio' }, 'No hay nada para preparar')]));
}

function tarjeta(p) {
  return el('article', { className: 'pedido ' + (p.entrega === 'mesa' ? 'local' : 'afuera') },
    el('div', { className: 'pedido-cabecera' },
      el('h2', {}, `N° ${p.numero}`),
      el('span', { className: 'origen' }, p.entrega === 'mesa' ? dondeVa(p) : `${dondeVa(p)} · de afuera`)),
    el('p', { className: 'meta' }, `Pedido hace ${minutosDesde(p.creado)} min`),
    // Lo ya hecho (bebidas, postres) no lo prepara la cocina: se ve apagado.
    el('ul', {}, ...p.items.map((i) => el('li', { className: i.sin_cocina ? 'sin-cocina' : '' },
      el('span', { className: 'cant', ariaLabel: `${i.cantidad} de` }, i.cantidad),
      el('div', {},
        el('strong', {}, i.nombre),
        i.sin_cocina
          ? el('span', { className: 'detalle' }, p.entrega === 'mesa' ? 'Lo llevan los mozos' : 'Lo pone la caja al entregar')
          : eleccion(i))))),
    el('button', { className: 'principal', onclick: () => listo(p.numero) }, 'Listo'));
}

async function listo(numero) {
  const { error } = await sb.from('pedidos').update({ estado: 'listo' }).eq('numero', numero);
  if (error) avisar(`No se pudo marcar el N° ${numero}. Probá de nuevo.`);
  cargar();
}

// Sin sesion: link para ingresar en la caja. Al volver a esta pestaña arranca sola, sin recargar.
function pedirIngreso() {
  $('aviso').hidden = false;
  $('aviso').replaceChildren('Primero ingresá en la caja: ',
    el('a', { href: 'caja.html' }, 'ir a ingresar'), '. Después volvé a esta pestaña y se actualiza sola.');
}

// Igual que la caja: tiempo real y, por las dudas, recarga cada 30 s.
let iniciada = false;
async function iniciar() {
  if (iniciada) return;
  if (!(await haySesion())) return pedirIngreso();
  if (iniciada) return; // otra llamada arranco mientras se esperaba la sesion
  iniciada = true;
  if (!(await aplicarPermisos('cocina'))) return;
  await cargar();
  sb.channel('cocina')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, cargar)
    .subscribe((estado) => {
      $('conexion').textContent = estado === 'SUBSCRIBED' ? 'En vivo' : 'Se actualiza cada 30 s';
    });
  setInterval(cargar, 30000);
}

// Se reintenta al iniciar sesion (aunque sea en otra pestaña) y al volver a esta pestaña.
sb.auth.onAuthStateChange((_evento, sesion) => { if (sesion) iniciar(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) iniciar(); });
iniciar();
