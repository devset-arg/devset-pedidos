// Logica del carrito, sin nada de pantalla: asi se puede probar con node --test.
// El total que calcula esto es solo para mostrar. El que vale lo calcula la base.
//
// "opciones" de UNA unidad, tal como las elige el cliente:
//   { presentacion: 'Docena', sabor: 'Sprite', rellenos: { Carne: 8, Pollo: 4 },
//     quitar: ['cebolla'], extras: ['Queso'], aderezos: ['Mayonesa'] }

export const MAX_POR_LINEA = 20; // igual que crear_pedido
export const MAX_LINEAS = 30;

export function presentacionDe(producto, nombre) {
  return producto.presentaciones.find((p) => p.nombre === nombre) ?? null;
}

// Cuantas empanadas (u otras unidades) trae lo elegido: 12 si es docena, 1 si no tiene presentaciones.
export function unidadesDe(producto, op) {
  return presentacionDe(producto, op.presentacion)?.unidades ?? 1;
}

// Precio de una unidad: presentacion (o precio del producto) + extras elegidos.
export function precioUnitario(producto, op) {
  const base = producto.presentaciones.length
    ? Number(presentacionDe(producto, op.presentacion)?.precio ?? 0)
    : Number(producto.precio);
  return producto.extras
    .filter((e) => (op.extras ?? []).includes(e.nombre))
    .reduce((suma, e) => suma + Number(e.precio), base);
}

const sumaRellenos = (op) => Object.values(op.rellenos ?? {}).reduce((s, n) => s + n, 0);

// Devuelve que le falta elegir al cliente, o null si esta todo bien.
export function validar(producto, op) {
  if (producto.presentaciones.length && !presentacionDe(producto, op.presentacion)) return 'Elegí una presentación';
  if (producto.sabores.length && !producto.sabores.includes(op.sabor)) return 'Elegí un sabor';
  if (producto.rellenos.length) {
    const faltan = unidadesDe(producto, op) - sumaRellenos(op);
    if (faltan > 0) return `Te ${faltan === 1 ? 'falta' : 'faltan'} elegir ${faltan} ${faltan === 1 ? 'relleno' : 'rellenos'}`;
    if (faltan < 0) return `Elegiste ${-faltan} de más`;
  }
  return null;
}

// Deja solo lo que corresponde al producto y en orden, para poder comparar dos unidades.
function normalizar(producto, op) {
  const ordenado = (lista) => [...(lista ?? [])].sort();
  return {
    presentacion: producto.presentaciones.length ? op.presentacion : null,
    sabor: producto.sabores.length ? op.sabor : null,
    rellenos: producto.rellenos.length
      ? Object.fromEntries(Object.entries(op.rellenos).filter(([, n]) => n > 0).sort())
      : null,
    quitar: ordenado(op.quitar),
    extras: ordenado(op.extras),
    aderezos: ordenado(op.aderezos),
  };
}

// Agrega una o varias unidades. opcionesPorUnidad tiene un elemento por unidad:
// si el cliente pide 3 hamburguesas distintas, llegan 3 opciones distintas.
// Las unidades iguales se juntan en una sola linea con cantidad.
export function agregar(carrito, producto, opcionesPorUnidad) {
  let nuevo = carrito;
  for (const op of opcionesPorUnidad) {
    const error = validar(producto, op);
    if (error) throw new Error(error);
    const elegido = normalizar(producto, op);
    const clave = JSON.stringify([producto.id, elegido]);
    const i = nuevo.findIndex((l) => l.clave === clave && l.cantidad < MAX_POR_LINEA);
    if (i >= 0) {
      nuevo = nuevo.map((l, j) => (j === i ? { ...l, cantidad: l.cantidad + 1 } : l));
    } else {
      nuevo = [...nuevo, {
        clave, producto_id: producto.id, nombre: producto.nombre, cantidad: 1,
        unitario: precioUnitario(producto, op), ...elegido,
      }];
    }
  }
  if (nuevo.length > MAX_LINEAS) throw new Error(`Máximo ${MAX_LINEAS} productos distintos por pedido`);
  return nuevo;
}

// Suma o resta unidades de una linea. Si llega a 0, la linea se va.
export function cambiarCantidad(carrito, indice, delta) {
  return carrito
    .map((l, i) => (i === indice ? { ...l, cantidad: Math.min(l.cantidad + delta, MAX_POR_LINEA) } : l))
    .filter((l) => l.cantidad > 0);
}

export function total(carrito) {
  return carrito.reduce((suma, l) => suma + l.unitario * l.cantidad, 0);
}

export function cantidadTotal(carrito) {
  return carrito.reduce((suma, l) => suma + l.cantidad, 0);
}

// Lo que se manda a crear_pedido: solo ids, cantidades y elecciones. Nunca precios.
export function armarItems(carrito) {
  if (carrito.length === 0) throw new Error('El carrito esta vacio');
  return carrito.map(({ producto_id, cantidad, presentacion, sabor, rellenos, quitar, extras, aderezos }) =>
    ({ producto_id, cantidad, presentacion, sabor, rellenos, quitar, extras, aderezos }));
}
