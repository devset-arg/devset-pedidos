// Ventas de un dia: resumen (total cobrado, efectivo, transferencia) y lista de todos los pedidos.
import { sb, haySesion } from './supabase.js';
import { aplicarPermisos } from './permisos.js';
import { resumenVentas, rangoDelDia, hoy, COBRADOS, NOMBRE_ESTADO } from './estados.js';
import { describirItem } from './describir.js';
import { el, pesos } from './dom.js';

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

async function cargar() {
  const { desde, hasta } = rangoDelDia($('fecha').value);
  // shortcut: trae hasta 1000 pedidos por dia (limite de Supabase por consulta); si un dia lo supera, paginar.
  const { data, error } = await sb.from('pedidos')
    .select('numero, estado, items, total, metodo_pago, creado, mesas(nombre)')
    .gte('creado', desde).lt('creado', hasta)
    .order('numero', { ascending: false }); // el ultimo pedido, arriba
  if (error) return avisar('No se pudieron cargar las ventas. Probá de nuevo.');
  avisar('');

  const r = resumenVentas(data);
  $('titulo').textContent = 'Ventas del ' + new Date($('fecha').value + 'T00:00:00').toLocaleDateString('es-AR');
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

$('filtro').addEventListener('submit', (e) => { e.preventDefault(); cargar(); });
$('imprimir').onclick = () => print();

async function iniciar() {
  if (!(await haySesion())) return avisar('Primero ingresá en la caja (Pedidos) y después volvé a esta página.');
  if (!(await aplicarPermisos('ventas'))) return;
  $('contenido').hidden = false;
  $('fecha').value = hoy();
  $('fecha').max = hoy();
  cargar();
}

iniciar();
