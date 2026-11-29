import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkMesa, esLocal } from '../js/mesas.js';

test('el link apunta a pedir.html en la misma carpeta publicada', () => {
  assert.equal(
    linkMesa('https://devset.github.io/devset-pedidos/qr.html', 'a1b2c3d4e5'),
    'https://devset.github.io/devset-pedidos/pedir.html?mesa=a1b2c3d4e5',
  );
});

test('no arrastra parametros de la pagina actual', () => {
  assert.equal(linkMesa('http://localhost:8080/qr.html?x=1#y', 'abc'), 'http://localhost:8080/pedir.html?mesa=abc');
});

test('detecta cuando se esta generando desde la compu', () => {
  assert.equal(esLocal('http://localhost:8080/qr.html'), true);
  assert.equal(esLocal('http://127.0.0.1:8080/qr.html'), true);
  assert.equal(esLocal('https://devset.github.io/devset-pedidos/qr.html'), false);
});
