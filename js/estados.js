// Que botones tiene cada estado y en que columna del panel aparece.
// Sin nada de pantalla: asi se puede probar con node --test.

export const COLUMNAS = [
  { estado: 'nuevo', titulo: 'Por cobrar' },
  { estado: 'pagado', titulo: 'En cocina' },
  { estado: 'listo', titulo: 'Listos para entregar' },
];

export const ACCIONES = {
  nuevo: [{ texto: 'Cobrado', estado: 'pagado' }, { texto: 'Cancelar', estado: 'cancelado' }],
  pagado: [{ texto: 'Listo', estado: 'listo' }, { texto: 'Cancelar', estado: 'cancelado' }],
  listo: [{ texto: 'Entregado', estado: 'entregado' }],
};

// Numeros de pedidos 'nuevo' que no estaban en la carga anterior (para que suene el aviso).
// En la primera carga (anteriores = null) no avisa, para no sonar por todo lo que ya habia.
export function pedidosNuevos(anteriores, pedidos) {
  if (anteriores === null) return [];
  return pedidos.filter((p) => p.estado === 'nuevo' && !anteriores.has(p.numero)).map((p) => p.numero);
}

// "2 x Hamburguesa clasica, sin cebolla, con Queso"
export function describirItem(item) {
  let texto = `${item.cantidad} x ${item.nombre}`;
  if (item.quitar.length) texto += `, sin ${item.quitar.join(', ')}`;
  if (item.extras.length) texto += `, con ${item.extras.map((e) => e.nombre).join(', ')}`;
  return texto;
}

export function minutosDesde(fechaISO, ahora = Date.now()) {
  return Math.floor((ahora - new Date(fechaISO).getTime()) / 60000);
}
