import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detalles, describirItem } from '../js/describir.js';

test('describe un item como lo guarda la base', () => {
  const item = {
    nombre: 'Hamburguesa', cantidad: 2, presentacion: null, sabor: null, rellenos: null,
    quitar: ['cebolla'], extras: [{ nombre: 'Queso', precio: 800 }], aderezos: ['Mayonesa', 'Ketchup'],
  };
  assert.equal(describirItem(item), '2 x Hamburguesa · Sin cebolla · Con Queso · Mayonesa, Ketchup');
});

test('describe empanadas y bebidas', () => {
  assert.deepEqual(detalles({ presentacion: 'Docena', rellenos: { Carne: 8, Pollo: 4 } }), ['Docena', '8 Carne, 4 Pollo']);
  assert.deepEqual(detalles({ sabor: 'Sprite', extras: ['Hielo'] }), ['Sprite', 'Con Hielo']);
});

test('pedidos viejos (sin los campos nuevos) no rompen', () => {
  assert.equal(describirItem({ nombre: 'Empanada', cantidad: 3, quitar: [], extras: [] }), '3 x Empanada');
});
