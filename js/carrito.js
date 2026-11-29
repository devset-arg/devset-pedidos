// Logica del carrito, sin nada de pantalla: asi se puede probar con node --test.
// El total que calcula esto es solo para mostrar. El que vale lo calcula la base.

// Precio de una unidad: precio del producto + precio de cada extra elegido.
export function precioUnitario(producto, nombresExtras) {
  const extras = producto.extras.filter((e) => nombresExtras.includes(e.nombre));
  return extras.reduce((suma, e) => suma + Number(e.precio), Number(producto.precio));
}

// Devuelve un carrito nuevo con la linea agregada (no modifica el original).
export function agregar(carrito, producto, cantidad, quitar, extras) {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) {
    throw new Error('La cantidad tiene que ser entre 1 y 20');
  }
  const linea = {
    producto_id: producto.id,
    nombre: producto.nombre,
    cantidad,
    quitar,
    extras,
    subtotal: precioUnitario(producto, extras) * cantidad,
  };
  return [...carrito, linea];
}

export function quitarLinea(carrito, indice) {
  return carrito.filter((_, i) => i !== indice);
}

export function total(carrito) {
  return carrito.reduce((suma, linea) => suma + linea.subtotal, 0);
}

// Lo que se manda a crear_pedido: solo ids, cantidades y elecciones. Nunca precios.
export function armarItems(carrito) {
  if (carrito.length === 0) throw new Error('El carrito esta vacio');
  return carrito.map(({ producto_id, cantidad, quitar, extras }) => ({ producto_id, cantidad, quitar, extras }));
}
