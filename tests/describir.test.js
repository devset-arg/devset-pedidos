import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detalles, describirItem, partes, nombrePieza } from '../js/describir.js';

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

test('promo de 2 hamburguesas: dice que lleva cada una', () => {
  const item = { nombre: 'Promo 2 hamburguesas', cantidad: 1, quitar: [], quitar_piezas: [['cheddar'], []], extras: [] };
  assert.equal(describirItem(item), '1 x Promo 2 hamburguesas · Hamburguesa 1: sin cheddar');
  assert.deepEqual(partes(item), [{ tipo: 'sin', texto: 'cheddar', pieza: 'Hamburguesa 1' }]);
});

test('nombrePieza segun el producto', () => {
  assert.equal(nombrePieza('Promo 2 milanesas + gaseosa', 2), 'Milanesa 2');
  assert.equal(nombrePieza('Promo 2 lomitos', 1), 'Sándwich 1');
  assert.equal(nombrePieza('Promo napolitana para 2', 1), 'Unidad 1');
  assert.equal(nombrePieza('Combo burger', 1), 'Hamburguesa 1');
});
