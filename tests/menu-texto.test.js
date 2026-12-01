import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renglones, extrasDeTexto, extrasATexto, presentacionesDeTexto, presentacionesATexto } from '../js/menu-texto.js';

test('renglones saca los vacios y los espacios', () => {
  assert.deepEqual(renglones(' lechuga \n\n cebolla\n'), ['lechuga', 'cebolla']);
});

test('extras: ida y vuelta', () => {
  const extras = extrasDeTexto('Queso: 800\nPanceta:1000');
  assert.deepEqual(extras, [{ nombre: 'Queso', precio: 800 }, { nombre: 'Panceta', precio: 1000 }]);
  assert.equal(extrasATexto(extras), 'Queso: 800\nPanceta: 1000');
});

test('extra sin precio da un error que explica como escribirlo', () => {
  assert.throws(() => extrasDeTexto('Queso'), /Queso: 800/);
  assert.throws(() => extrasDeTexto('Queso: mucho'), /mal escrito/);
});

test('presentaciones: ida y vuelta, con nombres de varias palabras', () => {
  const p = presentacionesDeTexto('Unidad (1): 1200\nMedia docena (6): 6500');
  assert.deepEqual(p, [{ nombre: 'Unidad', unidades: 1, precio: 1200 }, { nombre: 'Media docena', unidades: 6, precio: 6500 }]);
  assert.equal(presentacionesATexto(p), 'Unidad (1): 1200\nMedia docena (6): 6500');
});

test('presentacion sin unidades o con 0 unidades no se acepta', () => {
  assert.throws(() => presentacionesDeTexto('Docena: 12000'), /Docena \(12\): 12000/);
  assert.throws(() => presentacionesDeTexto('Nada (0): 10'), /mal escrita/);
});
