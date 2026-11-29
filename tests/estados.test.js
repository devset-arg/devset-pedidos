import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLUMNAS, ACCIONES, pedidosNuevos, describirItem, minutosDesde } from '../js/estados.js';

test('nada se manda a cocina sin cobrar: nuevo solo puede pasar a pagado o cancelado', () => {
  assert.deepEqual(ACCIONES.nuevo.map((a) => a.estado), ['pagado', 'cancelado']);
});

test('cada columna tiene acciones y cada accion lleva a un estado valido', () => {
  const validos = ['nuevo', 'pagado', 'listo', 'entregado', 'cancelado', 'vencido']; // igual que db/schema.sql
  for (const { estado } of COLUMNAS) {
    assert.ok(ACCIONES[estado].length > 0, `sin acciones: ${estado}`);
    for (const a of ACCIONES[estado]) assert.ok(validos.includes(a.estado), `estado invalido: ${a.estado}`);
  }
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

test('describe un item como lo guarda la base', () => {
  const item = { nombre: 'Hamburguesa clasica', cantidad: 2, quitar: ['cebolla'], extras: [{ nombre: 'Queso', precio: 800 }] };
  assert.equal(describirItem(item), '2 x Hamburguesa clasica, sin cebolla, con Queso');
  assert.equal(describirItem({ ...item, quitar: [], extras: [] }), '2 x Hamburguesa clasica');
});

test('minutos desde que se hizo el pedido', () => {
  const ahora = Date.parse('2026-11-29T21:10:30Z');
  assert.equal(minutosDesde('2026-11-29T21:00:00Z', ahora), 10);
});
