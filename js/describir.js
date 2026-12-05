// Texto de una linea de pedido. Sirve para el carrito del cliente, la caja, la cocina y ventas.
// Acepta extras como texto ("Queso") o como objeto ({nombre, precio}, como los guarda la base).
// Los pedidos viejos no tienen presentacion, sabor, rellenos ni aderezos: por eso los "?".

// En una promo con varias hamburguesas (productos.piezas > 1) cada una se arma aparte:
// "Hamburguesa 1", "Hamburguesa 2". El nombre sale del producto.
export function nombrePieza(nombreProducto, numero) {
  const texto = nombreProducto.toLowerCase();
  const pieza = /hambur|burger/.test(texto) ? 'Hamburguesa'
    : /milanesa/.test(texto) ? 'Milanesa'
      : /s[aá]ndwich|lomo|lomito/.test(texto) ? 'Sándwich'
        : /pizza/.test(texto) ? 'Pizza'
          : 'Unidad';
  return `${pieza} ${numero}`;
}

// Las partes de lo que eligio el cliente, cada una con su tipo para mostrarla destacada
// (en la caja y la cocina, "sin" va en rojo y "con" en verde).
// tipo: presentacion, rellenos, sabor, sin, con, salsas. pieza: "Hamburguesa 2" si es de una sola.
export function partes(item) {
  const p = [];
  if (item.presentacion) p.push({ tipo: 'presentacion', texto: item.presentacion });
  if (item.rellenos) p.push({ tipo: 'rellenos', texto: Object.entries(item.rellenos).map(([r, n]) => `${n} ${r}`).join(', ') });
  if (item.sabor) p.push({ tipo: 'sabor', texto: item.sabor });
  if (item.quitar?.length) p.push({ tipo: 'sin', texto: item.quitar.join(', ') });
  (item.quitar_piezas ?? []).forEach((lista, k) => {
    if (lista.length) p.push({ tipo: 'sin', texto: lista.join(', '), pieza: nombrePieza(item.nombre, k + 1) });
  });
  if (item.extras?.length) p.push({ tipo: 'con', texto: item.extras.map((e) => e.nombre ?? e).join(', ') });
  if (item.aderezos?.length) p.push({ tipo: 'salsas', texto: item.aderezos.join(', ') });
  return p;
}

// Las mismas partes en texto corrido: "Doble · Sin cebolla · Con Queso".
export function detalles(item) {
  return partes(item).map(({ tipo, texto, pieza }) => {
    const t = tipo === 'sin' ? 'Sin ' + texto : tipo === 'con' ? 'Con ' + texto : texto;
    return pieza ? `${pieza}: ${t.charAt(0).toLowerCase()}${t.slice(1)}` : t;
  });
}

export function describirItem(item) {
  return [`${item.cantidad} x ${item.nombre}`, ...detalles(item)].join(' · ');
}
