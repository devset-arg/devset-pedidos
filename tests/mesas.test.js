import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkMesa, esLocal, linkWhatsApp } from '../js/mesas.js';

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

test('linkWhatsApp completa el 549 de un celular de 10 numeros', () => {
  assert.equal(linkWhatsApp('381 555-1234'), 'https://wa.me/5493815551234');
  assert.equal(linkWhatsApp('5493815551234', 'Pedido N° 3'), 'https://wa.me/5493815551234?text=Pedido%20N%C2%B0%203');
});

test('linkWhatsApp devuelve vacio si el numero no sirve', () => {
  assert.equal(linkWhatsApp(''), '');
  assert.equal(linkWhatsApp('12345'), '');
  assert.equal(linkWhatsApp(null), '');
});

test('linkWhatsApp con web abre directo WhatsApp Web', () => {
  assert.equal(linkWhatsApp('381 555-1234', 'Hola', 'web'), 'https://web.whatsapp.com/send?phone=5493815551234&text=Hola');
  assert.equal(linkWhatsApp('381 555-1234', '', 'web'), 'https://web.whatsapp.com/send?phone=5493815551234');
});

test('linkWhatsApp con app abre la app de WhatsApp de la compu', () => {
  assert.equal(linkWhatsApp('381 555-1234', 'Hola', 'app'), 'whatsapp://send?phone=5493815551234&text=Hola');
});
