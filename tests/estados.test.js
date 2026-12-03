import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLUMNAS, ACCIONES, NOMBRE_ESTADO, pedidosNuevos, minutosDesde, resumenVentas, rangoDelDia, hoy,
  ESTADO_CLIENTE, FINALES, dondeVa, textoEstado } from '../js/estados.js';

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
