// Ventas de un dia: resumen (total cobrado, efectivo, transferencia) y lista de todos los pedidos.
import { sb, haySesion } from './supabase.js';
import { aplicarPermisos } from './permisos.js';
import { resumenVentas, rangoDelDia, hoy, COBRADOS, NOMBRE_ESTADO, casillerosDelMes, otroMes, ventasPorDia } from './estados.js';
import { describirItem } from './describir.js';
import { el, pesos, icono } from './dom.js';

const $ = (id) => document.getElementById(id);
const hora = (iso) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

const dato = (titulo, valor, clase = '') => el('div', { className: 'dato ' + clase }, el('span', {}, titulo), el('strong', {}, valor));

// Celda con titulo: en el celular la tabla se ve como tarjetas y el titulo aparece adelante.
const celda = (titulo, ...contenido) => {
  const td = el('td', {}, ...contenido);
  td.dataset.titulo = titulo;
  return td;
};

let fecha = hoy(); // el dia que se esta viendo, "2026-12-04"
let mes = fecha.slice(0, 7); // el mes del calendario, "2026-12"
let ventasDelMes = new Map(); // "2026-12-04" -> pedidos cobrados ese dia

async function cargar() {
  const { desde, hasta } = rangoDelDia(fecha);
  // shortcut: trae hasta 1000 pedidos por dia (limite de Supabase por consulta); si un dia lo supera, paginar.
  const { data, error } = await sb.from('pedidos')
    .select('numero, estado, items, total, metodo_pago, creado, mesas(nombre)')
    .gte('creado', desde).lt('creado', hasta)
    .order('numero', { ascending: false }); // el ultimo pedido, arriba
  if (error) return avisar('No se pudieron cargar las ventas. Probá de nuevo.');
  avisar('');

  const r = resumenVentas(data);
  $('titulo').textContent = 'Ventas del ' + new Date(fecha + 'T00:00:00')
    .toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('resumen').replaceChildren(
    dato(`Total cobrado (${r.cantidadCobrados} pedidos)`, pesos.format(r.cobrado), 'destacado'),
    dato('Efectivo', pesos.format(r.efectivo)),
    dato('Transferencia', pesos.format(r.transferencia)),
    dato(`Sin cobrar (${r.cantidadSinCobrar})`, pesos.format(r.sinCobrar)),
    dato('Cancelados o vencidos', String(r.anulados)),
  );

  $('filas').replaceChildren(...(data.length ? data.map((p) => {
    const fila = el('tr', { className: COBRADOS.includes(p.estado) || p.estado === 'nuevo' ? '' : 'anulado' },
      celda('N°', el('strong', {}, String(p.numero))),
      celda('Hora', hora(p.creado)),
      celda('Mesa', p.mesas.nombre),
      celda('Pedido', ...p.items.map((i) => el('span', { className: 'detalle' }, describirItem(i)))),
      celda('Pago', p.metodo_pago),
      celda('Estado', el('span', { className: 'pastilla estado-' + p.estado }, NOMBRE_ESTADO[p.estado])),
      celda('Total', pesos.format(p.total)),
    );
    fila.lastChild.className = 'num';
    return fila;
  }) : [el('tr', {}, el('td', { colSpan: 7, className: 'vacio' }, 'No hubo pedidos ese día'))]));
}

$('imprimir').onclick = () => print();

// ---------- Calendario ----------
// Trae solo fecha y estado de los pedidos del mes, para marcar con un punto los dias con ventas.
async function marcarMes() {
  const [anio, numero] = mes.split('-').map(Number);
  const desde = new Date(anio, numero - 1, 1).toISOString();
  const hasta = new Date(anio, numero, 1).toISOString();
  const todos = [];
  for (let i = 0; ; i += 1000) { // de a 1000 (el limite de Supabase por consulta)
    const { data, error } = await sb.from('pedidos').select('creado, estado')
      .gte('creado', desde).lt('creado', hasta).in('estado', COBRADOS).range(i, i + 999);
    if (error) break;
    todos.push(...data);
    if (data.length < 1000) break;
  }
  ventasDelMes = ventasPorDia(todos);
  dibujarCalendario();
}

function dibujarCalendario() {
  const hoyDia = hoy();
  const [anio, numero] = mes.split('-').map(Number);
  const nombreMes = new Date(anio, numero - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
  $('mes').textContent = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);
  $('mes-siguiente').disabled = mes >= hoyDia.slice(0, 7); // no hay ventas en el futuro
  $('dias').replaceChildren(...casillerosDelMes(mes).map((dia) => {
    if (!dia) return el('span', { className: 'cal-hueco' });
    const cantidad = ventasDelMes.get(dia) ?? 0;
    const boton = el('button', {
      type: 'button', className: 'cal-dia' + (cantidad ? ' con-ventas' : '') + (dia === hoyDia ? ' hoy' : ''),
      disabled: dia > hoyDia,
      ariaLabel: `${Number(dia.slice(8))}${cantidad ? `, ${cantidad} ${cantidad === 1 ? 'venta' : 'ventas'}` : ''}`,
      onclick: () => { fecha = dia; dibujarCalendario(); cargar(); },
    }, String(Number(dia.slice(8))));
    if (dia === fecha) boton.setAttribute('aria-pressed', 'true');
    return boton;
  }));
}

$('mes-anterior').append(icono('volver'));
$('mes-siguiente').append(icono('volver'));
$('mes-anterior').onclick = () => { mes = otroMes(mes, -1); marcarMes(); };
$('mes-siguiente').onclick = () => { mes = otroMes(mes, 1); marcarMes(); };

async function iniciar() {
  if (!(await haySesion())) return avisar('Primero ingresá en la caja (Pedidos) y después volvé a esta página.');
  if (!(await aplicarPermisos('ventas'))) return;
  $('contenido').hidden = false;
  dibujarCalendario();
  cargar();
  marcarMes();
}

iniciar();
