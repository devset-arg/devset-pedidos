import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLUMNAS, ACCIONES, NOMBRE_ESTADO, pedidosNuevos, minutosDesde, resumenVentas, rangoDelDia, hoy,
  ESTADO_CLIENTE, FINALES, dondeVa, textoEstado, esRapido, accionesDe, ordenar, paraLosMozos, mozosPendientes, completarSinCocina,
  mensajeCliente, avisoCliente, casillerosDelMes, otroMes, ventasPorDia } from '../js/estados.js';

const VALIDOS = ['nuevo', 'pagado', 'listo', 'entregado', 'cancelado', 'vencido']; // igual que db/schema.sql

test('nada se manda a cocina sin cobrar: nuevo solo puede pasar a pagado o cancelado', () => {
  assert.deepEqual(ACCIONES.nuevo.map((a) => a.estado), ['pagado', 'cancelado']);
});

test('cada columna tiene acciones y cada accion lleva a un estado valido', () => {
  for (const { estado } of COLUMNAS) {
    assert.ok(ACCIONES[estado].length > 0, `sin acciones: ${estado}`);
    for (const a of ACCIONES[estado]) assert.ok(VALIDOS.includes(a.estado), `estado invalido: ${a.estado}`);
  }
});

test('todos los estados tienen nombre para mostrar', () => {
  assert.deepEqual(Object.keys(NOMBRE_ESTADO).sort(), [...VALIDOS].sort());
});

test('en la primera carga no suena el aviso', () => {
  assert.deepEqual(pedidosNuevos(null, [{ numero: 1, estado: 'nuevo' }]), []);
});

test('suena solo por pedidos nuevos que no estaban antes', () => {
  const antes = new Set([1, 2]);
  const ahora = [
    { numero: 1, estado: 'nuevo' },
    { numero: 2, estado: 'pagado' },
    { numero: 3, estado: 'nuevo' },
    { numero: 4, estado: 'pagado' },
  ];
  assert.deepEqual(pedidosNuevos(antes, ahora), [3]);
});

test('minutos desde que se hizo el pedido', () => {
  const ahora = Date.parse('2026-11-29T21:10:30Z');
  assert.equal(minutosDesde('2026-11-29T21:00:00Z', ahora), 10);
});

test('ventas: solo suma lo cobrado, separado por forma de pago', () => {
  const r = resumenVentas([
    { estado: 'entregado', metodo_pago: 'efectivo', total: 10000 },
    { estado: 'listo', metodo_pago: 'transferencia', total: 5000 },
    { estado: 'pagado', metodo_pago: 'efectivo', total: 2500.5 },
    { estado: 'nuevo', metodo_pago: 'efectivo', total: 9999 },
    { estado: 'cancelado', metodo_pago: 'efectivo', total: 7000 },
    { estado: 'vencido', metodo_pago: 'transferencia', total: 3000 },
  ]);
  assert.equal(r.cobrado, 17500.5);
  assert.equal(r.efectivo, 12500.5);
  assert.equal(r.transferencia, 5000);
  assert.equal(r.cantidadCobrados, 3);
  assert.equal(r.sinCobrar, 9999);
  assert.equal(r.cantidadSinCobrar, 1);
  assert.equal(r.anulados, 2);
});

test('ventas de un dia sin pedidos da todo en 0', () => {
  assert.equal(resumenVentas([]).cobrado, 0);
});

test('el rango del dia dura 24 horas y arranca a la medianoche local', () => {
  const { desde, hasta } = rangoDelDia('2026-11-29');
  assert.equal(Date.parse(hasta) - Date.parse(desde), 24 * 60 * 60 * 1000);
  const d = new Date(desde);
  assert.deepEqual([d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours()], [2026, 11, 29, 0]);
});

test('hoy usa la fecha local', () => {
  assert.equal(hoy(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('la cocina avisa solo por pedidos pagados nuevos', () => {
  const ahora = [{ numero: 1, estado: 'pagado' }, { numero: 2, estado: 'nuevo' }];
  assert.deepEqual(pedidosNuevos(new Set(), ahora, 'pagado'), [1]);
});

test('el cliente tiene un texto para cada estado, y los finales existen', () => {
  assert.deepEqual(Object.keys(ESTADO_CLIENTE).sort(), [...VALIDOS].sort());
  for (const e of FINALES) assert.ok(VALIDOS.includes(e));
});

test('dondeVa: mesa, retiro o envio', () => {
  assert.equal(dondeVa({ entrega: 'mesa', mesas: { nombre: 'Mesa 2' } }), 'Mesa 2');
  assert.equal(dondeVa({ mesas: { nombre: 'Mesa 1' } }), 'Mesa 1'); // pedidos viejos, sin entrega
  assert.equal(dondeVa({ entrega: 'retiro', mesas: { nombre: 'Para llevar' } }), 'Retira');
  assert.equal(dondeVa({ entrega: 'envio' }), 'Envío');
});

test('pedido por link cancelado o vencido: se pide escribir por WhatsApp, no ir a la caja', () => {
  assert.match(textoEstado('cancelado', true), /WhatsApp/);
  assert.match(textoEstado('vencido', true), /WhatsApp/);
  assert.match(textoEstado('cancelado', false), /caja/);
  assert.equal(textoEstado('listo', true), ESTADO_CLIENTE.listo);
  assert.match(textoEstado('pagado', true, true), /cadete/); // envio en efectivo: no dice "pago confirmado"
  assert.equal(textoEstado('pagado', true), ESTADO_CLIENTE.pagado);
});

// ---------- Entrega rapida: lo que llevan los mozos (bebidas, postres) ----------
const postre = { nombre: 'Chocotorta', sin_cocina: true };
const lomo = { nombre: 'Sándwich de lomo', sin_cocina: false };

test('un pedido es rapido solo si todo lo pedido ya esta hecho', () => {
  assert.equal(esRapido({ items: [postre, { nombre: 'Gaseosa', sin_cocina: true }] }), true);
  assert.equal(esRapido({ items: [postre, lomo] }), false);
  assert.equal(esRapido({ items: [{ nombre: 'Pedido viejo sin la marca' }] }), false);
});

test('un rapido cobrado se da por entregado (sale del tablero); el resto sigue igual', () => {
  assert.deepEqual(accionesDe({ estado: 'nuevo', items: [postre] }).map((a) => a.estado), ['entregado', 'cancelado']);
  assert.deepEqual(accionesDe({ estado: 'nuevo', items: [lomo] }), ACCIONES.nuevo);
  assert.deepEqual(accionesDe({ estado: 'listo', items: [postre] }), ACCIONES.listo);
});

test('los rapidos van arriba de su columna; despues, por numero', () => {
  const pedidos = [
    { numero: 10, items: [lomo] }, { numero: 12, items: [postre] }, { numero: 11, items: [lomo] }, { numero: 13, items: [postre] },
  ];
  assert.deepEqual(ordenar(pedidos).map((p) => p.numero), [12, 13, 10, 11]);
});

test('en un pedido con comida, marca lo que llevan los mozos apenas se paga', () => {
  assert.deepEqual(paraLosMozos({ entrega: 'mesa', items: [lomo, postre] }), [postre]);
  assert.deepEqual(paraLosMozos({ entrega: 'mesa', items: [lomo] }), []);
  assert.deepEqual(paraLosMozos({ entrega: 'mesa', items: [postre] }), []); // rapido: todo va ya
});

test('retiro y envio no tienen mozos: la bebida sale con la comida', () => {
  assert.deepEqual(paraLosMozos({ entrega: 'retiro', items: [lomo, postre] }), []);
  assert.deepEqual(paraLosMozos({ entrega: 'envio', items: [lomo, postre] }), []);
  assert.deepEqual(mozosPendientes({ entrega: 'envio', estado: 'pagado', items: [lomo, postre] }), []);
});

test('cobrado con comida: lo de los mozos queda aparte hasta que lo llevan', () => {
  const p = { entrega: 'mesa', estado: 'pagado', items: [lomo, postre] };
  assert.deepEqual(mozosPendientes(p), [postre]);
  assert.deepEqual(mozosPendientes({ ...p, mozos_entregado: true }), []);
  assert.deepEqual(mozosPendientes({ ...p, estado: 'nuevo' }), []); // primero se cobra
  assert.deepEqual(mozosPendientes({ estado: 'pagado', items: [lomo] }), []);
});

test('pedidos sin la marca sin_cocina se completan con los productos listos para entregar', () => {
  const [p] = completarSinCocina([{ items: [{ producto_id: 1 }, { producto_id: 2 }] }], new Set([2]));
  assert.deepEqual(p.items.map((i) => i.sin_cocina), [false, true]);
  const [sinId] = completarSinCocina([{ items: [{ nombre: 'Lomo' }] }], new Set([undefined]));
  assert.equal(sinId.items[0].sin_cocina, false); // sin numero de producto no se adivina
});

// ---------- Avisos al cliente ----------

const link = (cambios) => ({ numero: 45, cliente: 'Juan', telefono: '3815551234', entrega: 'retiro', metodo_pago: 'transferencia', estado: 'listo', ...cambios });

test('mensajeCliente: listo para retirar', () => {
  assert.equal(mensajeCliente(link({}), '$ 10.000'), 'Hola Juan, tu pedido N° 45 ya está listo. Podés pasar a retirarlo.');
});

test('mensajeCliente: envio en efectivo recuerda la plata para el cadete', () => {
  const p = link({ entrega: 'envio', metodo_pago: 'efectivo' });
  assert.match(mensajeCliente(p, '$ 10.000'), /sale con el cadete\. Tené \$ 10\.000 en efectivo/);
  assert.match(mensajeCliente({ ...p, estado: 'pagado' }, '$ 10.000'), /recibimos tu pedido N° 45 y ya lo estamos preparando/);
});

test('mensajeCliente: pago confirmado', () => {
  assert.equal(mensajeCliente(link({ estado: 'pagado' }), '$ 1'), 'Hola Juan, confirmamos el pago de tu pedido N° 45. Ya lo estamos preparando.');
});

test('mensajeCliente: sin telefono o sin novedad no hay mensaje', () => {
  assert.equal(mensajeCliente(link({ telefono: null }), '$ 1'), '');
  assert.equal(mensajeCliente(link({ estado: 'nuevo' }), '$ 1'), '');
  assert.equal(mensajeCliente(link({ estado: 'entregado' }), '$ 1'), '');
});

test('avisoCliente: avisa solo cuando cambia despues de empezar a seguirlo', () => {
  assert.equal(avisoCliente(undefined, 'pagado', 7, false), null); // recien empieza
  assert.equal(avisoCliente('pagado', 'pagado', 7, false), null); // sin cambio
  assert.equal(avisoCliente('listo', 'entregado', 7, false), null); // ya lo tiene
  assert.deepEqual(avisoCliente('pagado', 'listo', 7, false), { titulo: 'Pedido N° 7', texto: '¡Tu pedido está listo!' });
  assert.equal(avisoCliente('nuevo', 'cancelado', 7, true).texto, 'Pedido cancelado. Escribinos por WhatsApp y lo resolvemos.');
});

// ---------- Calendario de ventas ----------

test('el mes arranca el lunes: diciembre 2026 empieza martes (1 hueco)', () => {
  const c = casillerosDelMes('2026-12');
  assert.equal(c[0], null);
  assert.equal(c[1], '2026-12-01');
  assert.equal(c.at(-1), '2026-12-31');
  assert.equal(c.length, 32);
});

test('febrero bisiesto y salto de año', () => {
  assert.equal(casillerosDelMes('2028-02').at(-1), '2028-02-29');
  assert.equal(otroMes('2026-01', -1), '2025-12');
  assert.equal(otroMes('2026-12', 1), '2027-01');
});

test('ventas por dia: solo cuenta lo cobrado', () => {
  const p = (d, estado) => ({ creado: new Date(2026, 11, d, 12).toISOString(), estado });
  const m = ventasPorDia([p(4, 'pagado'), p(4, 'entregado'), p(4, 'cancelado'), p(5, 'nuevo'), p(6, 'listo')]);
  assert.equal(m.get('2026-12-04'), 2);
  assert.equal(m.has('2026-12-05'), false);
  assert.equal(m.get('2026-12-06'), 1);
});
