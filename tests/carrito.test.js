import { test } from 'node:test';
import assert from 'node:assert/strict';
import { precioUnitario, validar, agregar, agregarConRellenos, cambiarCantidad, total, cantidadTotal, armarItems } from '../js/carrito.js';

// Copias de como llegan los productos desde Supabase.
const base = { ingredientes: [], extras: [], aderezos: [], sabores: [], presentaciones: [], rellenos: [] };
const hamburguesa = {
  ...base, id: 1, nombre: 'Hamburguesa', precio: 6500,
  ingredientes: ['lechuga', 'cebolla'],
  extras: [{ nombre: 'Queso', precio: 800 }, { nombre: 'Huevo', precio: 600 }],
  aderezos: ['Mayonesa', 'Ketchup'],
};
const empanadas = {
  ...base, id: 3, nombre: 'Empanadas', precio: 1200,
  presentaciones: [
    { nombre: 'Unidad', unidades: 1, precio: 1200 },
    { nombre: 'Media docena', unidades: 6, precio: 6500 },
    { nombre: 'Docena', unidades: 12, precio: 12000 },
  ],
  rellenos: ['Carne', 'Pollo', 'Humita'],
};
const gaseosa = { ...base, id: 6, nombre: 'Gaseosa', precio: 2000, sabores: ['Coca-Cola', 'Sprite'] };

test('precio: extras suman, quitar y aderezos no', () => {
  assert.equal(precioUnitario(hamburguesa, { extras: [] }), 6500);
  assert.equal(precioUnitario(hamburguesa, { extras: ['Queso', 'Huevo'], quitar: ['cebolla'], aderezos: ['Mayonesa'] }), 7900);
});

test('precio: la presentacion reemplaza al precio del producto', () => {
  assert.equal(precioUnitario(empanadas, { presentacion: 'Docena' }), 12000);
  assert.equal(precioUnitario(empanadas, { presentacion: 'Media docena' }), 6500);
});

test('validar: sabor obligatorio en bebidas', () => {
  assert.equal(validar(gaseosa, {}), 'Elegí un sabor');
  assert.equal(validar(gaseosa, { sabor: 'Fernet' }), 'Elegí un sabor');
  assert.equal(validar(gaseosa, { sabor: 'Sprite' }), null);
});

test('validar: los rellenos tienen que sumar la presentacion', () => {
  assert.equal(validar(empanadas, { rellenos: {} }), 'Elegí una presentación');
  assert.equal(validar(empanadas, { presentacion: 'Docena', rellenos: { Carne: 6, Pollo: 5 } }), 'Te falta elegir 1 relleno');
  assert.equal(validar(empanadas, { presentacion: 'Docena', rellenos: { Carne: 2 } }), 'Te faltan elegir 10 rellenos');
  assert.equal(validar(empanadas, { presentacion: 'Media docena', rellenos: { Carne: 7 } }), 'Elegiste 1 de más');
  assert.equal(validar(empanadas, { presentacion: 'Docena', rellenos: { Carne: 6, Pollo: 6 } }), null);
});

test('rellenos: se reparten entre toda la cantidad', () => {
  // 3 unidades = 3 rellenos (antes pedia 1 de 1)
  assert.equal(validar(empanadas, { presentacion: 'Unidad', rellenos: { Carne: 1 } }, 3), 'Te faltan elegir 2 rellenos');
  assert.equal(validar(empanadas, { presentacion: 'Unidad', rellenos: { Carne: 2, Pollo: 1 } }, 3), null);
  // 3 medias docenas = 18
  assert.equal(validar(empanadas, { presentacion: 'Media docena', rellenos: { Carne: 13, Pollo: 5 } }, 3), null);
  // 4 docenas = 48, de a media docena (2 gustos por docena)
  assert.equal(validar(empanadas, { presentacion: 'Docena', rellenos: { Carne: 24, Pollo: 24 } }, 4), null);
  assert.equal(validar(empanadas, { presentacion: 'Docena', rellenos: { Carne: 8, Pollo: 4 } }), 'Los rellenos van de a 6');
});

test('agregar con rellenos: una linea con la cantidad y los rellenos de todo', () => {
  const c = agregarConRellenos([], empanadas, { presentacion: 'Docena', rellenos: { Carne: 18, Pollo: 6, Humita: 0 } }, 2);
  assert.equal(c.length, 1);
  assert.equal(c[0].cantidad, 2);
  assert.deepEqual(c[0].rellenos, { Carne: 18, Pollo: 6 });
  assert.equal(total(c), 24000);
  assert.throws(() => agregarConRellenos([], empanadas, { presentacion: 'Docena', rellenos: { Carne: 12 } }, 2), /faltan/);
});

test('opciones sin stock: no se pueden elegir', () => {
  const sinQueso = { ...hamburguesa, opciones_sin_stock: ['Queso', 'lechuga'] };
  assert.equal(validar(sinQueso, { extras: ['Queso'] }), 'Sin stock: Queso');
  assert.equal(validar(sinQueso, { extras: ['Huevo'], quitar: ['lechuga'] }), null);
  const sinPollo = { ...empanadas, opciones_sin_stock: ['Pollo'] };
  assert.equal(validar(sinPollo, { presentacion: 'Docena', rellenos: { Carne: 6, Pollo: 6 } }), 'Sin stock: Pollo');
  assert.equal(validar(sinPollo, { presentacion: 'Docena', rellenos: { Carne: 12, Pollo: 0 } }), null);
});

test('3 hamburguesas: 2 iguales y 1 distinta quedan en 2 lineas', () => {
  const c = agregar([], hamburguesa, [
    { quitar: ['cebolla'], extras: ['Queso'], aderezos: ['Ketchup', 'Mayonesa'] },
    { quitar: ['cebolla'], extras: ['Queso'], aderezos: ['Mayonesa', 'Ketchup'] }, // mismo, en otro orden
    { quitar: [], extras: [], aderezos: [] },
  ]);
  assert.equal(c.length, 2);
  assert.equal(c[0].cantidad, 2);
  assert.equal(c[1].cantidad, 1);
  assert.equal(total(c), 7300 * 2 + 6500);
  assert.equal(cantidadTotal(c), 3);
});

test('agregar despues algo igual suma a la linea que ya estaba', () => {
  let c = agregar([], gaseosa, [{ sabor: 'Sprite' }]);
  c = agregar(c, gaseosa, [{ sabor: 'Sprite' }, { sabor: 'Coca-Cola' }]);
  assert.deepEqual(c.map((l) => [l.sabor, l.cantidad]), [['Sprite', 2], ['Coca-Cola', 1]]);
});

test('rellenos en 0 no cuentan para comparar ni se mandan', () => {
  const c = agregar([], empanadas, [
    { presentacion: 'Media docena', rellenos: { Carne: 6, Pollo: 0 } },
    { presentacion: 'Media docena', rellenos: { Carne: 6 } },
  ]);
  assert.equal(c.length, 1);
  assert.deepEqual(c[0].rellenos, { Carne: 6 });
});

test('si falta elegir algo, no se agrega nada', () => {
  assert.throws(() => agregar([], gaseosa, [{ sabor: 'Sprite' }, {}]), /sabor/);
});

test('cambiar cantidad: sumar, restar, y a 0 se va la linea', () => {
  let c = agregar([], gaseosa, [{ sabor: 'Sprite' }]);
  c = cambiarCantidad(c, 0, +1);
  assert.equal(c[0].cantidad, 2);
  c = cambiarCantidad(c, 0, -2);
  assert.equal(c.length, 0);
});

test('nunca mas de 20 por linea (limite de la base)', () => {
  let c = agregar([], gaseosa, Array(20).fill({ sabor: 'Sprite' }));
  assert.equal(cambiarCantidad(c, 0, +1)[0].cantidad, 20);
  c = agregar(c, gaseosa, [{ sabor: 'Sprite' }]);
  assert.deepEqual(c.map((l) => l.cantidad), [20, 1]);
});

test('lo que se manda a la base no lleva precios', () => {
  const c = agregar([], hamburguesa, [{ quitar: ['cebolla'], extras: ['Queso'], aderezos: ['Mayonesa'] }]);
  assert.deepEqual(armarItems(c), [{
    producto_id: 1, cantidad: 1, presentacion: null, sabor: null, rellenos: null,
    quitar: ['cebolla'], extras: ['Queso'], aderezos: ['Mayonesa'],
  }]);
});

test('un carrito vacio no se manda', () => {
  assert.throws(() => armarItems([]), /vacio/);
});

// Promo de 2 hamburguesas: se elige que le saca a cada una.
const promo = { ...base, id: 9, nombre: 'Promo 2 hamburguesas', precio: 16000, piezas: 2, ingredientes: ['cheddar', 'barbacoa'] };

test('promo de 2: lo que se saca va por hamburguesa y se manda a la base', () => {
  const c = agregar([], promo, [{ quitar: [], quitar_piezas: [['barbacoa', 'cheddar'], []], extras: [], aderezos: [] }]);
  assert.deepEqual(c[0].quitar_piezas, [['barbacoa', 'cheddar'], []]);
  assert.deepEqual(armarItems(c)[0].quitar_piezas, [['barbacoa', 'cheddar'], []]);
});

test('promo de 2: la 1 sin cheddar y la 2 sin cheddar no es lo mismo que al reves', () => {
  let c = agregar([], promo, [{ quitar: [], quitar_piezas: [['cheddar'], []] }]);
  c = agregar(c, promo, [{ quitar: [], quitar_piezas: [[], ['cheddar']] }]);
  c = agregar(c, promo, [{ quitar: [], quitar_piezas: [['cheddar'], []] }]);
  assert.deepEqual(c.map((l) => l.cantidad), [2, 1]);
});

test('un producto comun no manda quitar_piezas', () => {
  const c = agregar([], hamburguesa, [{ quitar: ['cebolla'], quitar_piezas: [['x'], ['y']] }]);
  assert.equal('quitar_piezas' in armarItems(c)[0], false);
});
