import { test } from 'node:test';
import assert from 'node:assert/strict';
import { precioUnitario, agregar, quitarLinea, total, armarItems } from '../js/carrito.js';

// Copia de como llega un producto desde Supabase.
const hamburguesa = {
  id: 1,
  nombre: 'Hamburguesa clasica',
  precio: 6500,
  ingredientes: ['lechuga', 'tomate', 'cebolla'],
  extras: [{ nombre: 'Queso', precio: 800 }, { nombre: 'Huevo', precio: 600 }],
};

test('el precio suma los extras elegidos', () => {
  assert.equal(precioUnitario(hamburguesa, []), 6500);
  assert.equal(precioUnitario(hamburguesa, ['Queso', 'Huevo']), 7900);
});

test('quitar ingredientes no cambia el precio', () => {
  const c = agregar([], hamburguesa, 1, ['cebolla', 'tomate'], []);
  assert.equal(c[0].subtotal, 6500);
});

test('el subtotal multiplica por la cantidad', () => {
  const c = agregar([], hamburguesa, 2, ['cebolla'], ['Queso']);
  assert.equal(c[0].subtotal, 14600); // igual que la prueba de la base
});

test('cantidades invalidas se rechazan', () => {
  assert.throws(() => agregar([], hamburguesa, 0, [], []));
  assert.throws(() => agregar([], hamburguesa, 21, [], []));
  assert.throws(() => agregar([], hamburguesa, 1.5, [], []));
});

test('total y quitar una linea', () => {
  let c = agregar([], hamburguesa, 1, [], []);
  c = agregar(c, hamburguesa, 1, [], ['Queso']);
  assert.equal(total(c), 6500 + 7300);
  c = quitarLinea(c, 0);
  assert.equal(c.length, 1);
  assert.equal(total(c), 7300);
});

test('lo que se manda a la base no lleva precios', () => {
  const c = agregar([], hamburguesa, 2, ['cebolla'], ['Queso']);
  assert.deepEqual(armarItems(c), [{ producto_id: 1, cantidad: 2, quitar: ['cebolla'], extras: ['Queso'] }]);
});

test('un carrito vacio no se manda', () => {
  assert.throws(() => armarItems([]), /vacio/);
});
