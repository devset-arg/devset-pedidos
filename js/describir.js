// Texto de una linea de pedido. Sirve para el carrito del cliente y para la caja.
// Acepta extras como texto ("Queso") o como objeto ({nombre, precio}, como los guarda la base).
// Los pedidos viejos no tienen presentacion, sabor, rellenos ni aderezos: por eso los "?".

export function detalles(item) {
  const d = [];
  if (item.presentacion) d.push(item.presentacion);
  if (item.rellenos) d.push(Object.entries(item.rellenos).map(([r, n]) => `${n} ${r}`).join(', '));
  if (item.sabor) d.push(item.sabor);
  if (item.quitar?.length) d.push('Sin ' + item.quitar.join(', '));
  if (item.extras?.length) d.push('Con ' + item.extras.map((e) => e.nombre ?? e).join(', '));
  if (item.aderezos?.length) d.push(item.aderezos.join(', '));
  return d;
}

export function describirItem(item) {
  return [`${item.cantidad} x ${item.nombre}`, ...detalles(item)].join(' · ');
}
