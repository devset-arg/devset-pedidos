import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerOrdenCategorias, categoriasEnOrden, ordenarCarta, seVendeEn, mover, leerDestacados } from '../js/orden.js';

const p = (id, nombre, categoria, orden = 0, o = {}) => ({ id, nombre, categoria, orden, ...o });
const carta = [p(1, 'Lomo', 'Sándwiches', 2), p(2, 'Coca', 'Bebidas'), p(3, 'Milanesa', 'Sándwiches', 1), p(4, 'Promo', 'Promos')];

test('lee el orden de categorias aunque venga vacio o roto', () => {
  assert.deepEqual(leerOrdenCategorias('["Promos","Bebidas"]'), ['Promos', 'Bebidas']);
  assert.deepEqual(leerOrdenCategorias(''), []);
  assert.deepEqual(leerOrdenCategorias('no es json'), []);
});

test('categorias en el orden del dueno; las demas, como siempre (por el primer producto cargado)', () => {
  assert.deepEqual(categoriasEnOrden(carta, ['Promos']), ['Promos', 'Sándwiches', 'Bebidas']);
  assert.deepEqual(categoriasEnOrden(carta, ['Vieja', 'Bebidas']), ['Bebidas', 'Sándwiches', 'Promos']);
  assert.deepEqual(categoriasEnOrden(carta), ['Sándwiches', 'Bebidas', 'Promos']);
});

test('sin ordenar todavia (orden 0): como siempre, por id', () => {
  const sinOrden = [p(5, 'B', 'X'), p(2, 'A', 'X')];
  assert.deepEqual(ordenarCarta(sinOrden).map((x) => x.id), [2, 5]);
});

test('ordena por categoria y despues por el orden elegido', () => {
  assert.deepEqual(ordenarCarta(carta, ['Sándwiches', 'Promos']).map((x) => x.id), [3, 1, 4, 2]);
});

test('canal: mesa u online; sin la columna se vende en los dos', () => {
  assert.equal(seVendeEn({ en_mesa: false, en_link: true }, false), false);
  assert.equal(seVendeEn({ en_mesa: false, en_link: true }, true), true);
  assert.equal(seVendeEn({}, true), true);
});

test('mover y destacados', () => {
  assert.deepEqual(mover(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(leerDestacados('3, 4,,3,x'), [3, 4]);
});
