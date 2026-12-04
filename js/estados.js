// Que botones tiene cada estado, en que columna aparece y como se suman las ventas.
// Sin nada de pantalla: asi se puede probar con node --test.

export const COLUMNAS = [
  { estado: 'nuevo', titulo: 'Por cobrar' },
  { estado: 'pagado', titulo: 'En cocina' },
  { estado: 'listo', titulo: 'Listos' },
];

export const ACCIONES = {
  nuevo: [{ texto: 'Cobrado', estado: 'pagado' }, { texto: 'Cancelar', estado: 'cancelado' }],
  pagado: [{ texto: 'Listo', estado: 'listo' }, { texto: 'Cancelar', estado: 'cancelado' }],
  listo: [{ texto: 'Entregado', estado: 'entregado' }],
};

// Entrega rapida: todo lo pedido ya esta hecho (bebidas, postres; productos "listo para entregar").
// No pasa por cocina: al cobrarlo va directo a "Listos".
export function esRapido(p) {
  return p.items.length > 0 && p.items.every((i) => i.sin_cocina);
}

// Los botones de cada pedido. Uno rapido sin cobrar salta la cocina.
export function accionesDe(p) {
  if (p.estado === 'nuevo' && esRapido(p)) {
    return [{ texto: 'Cobrado', estado: 'listo' }, { texto: 'Cancelar', estado: 'cancelado' }];
  }
  return ACCIONES[p.estado];
}

// Orden dentro de cada columna: primero los rapidos (se entregan en un momento), despues por numero.
export function ordenar(pedidos) {
  return [...pedidos].sort((a, b) => Number(esRapido(b)) - Number(esRapido(a)) || a.numero - b.numero);
}

// Otros pedidos abiertos de la misma mesa (ej. pidio un postre despues): para entregarlos juntos.
export function otrosDeLaMesa(p, pedidos) {
  if (p.entrega !== 'mesa') return [];
  return pedidos
    .filter((o) => o.numero !== p.numero && o.entrega === 'mesa' && o.mesas?.nombre === p.mesas?.nombre)
    .map((o) => o.numero);
}

// Un pedido cuenta como venta recien cuando se cobro.
export const COBRADOS = ['pagado', 'listo', 'entregado'];

export const NOMBRE_ESTADO = {
  nuevo: 'Sin cobrar', pagado: 'En cocina', listo: 'Listo', entregado: 'Entregado',
  cancelado: 'Cancelado', vencido: 'Vencido',
};

// Numeros de pedidos en ese estado que no estaban en la carga anterior (para que suene el aviso).
// En la primera carga (anteriores = null) no avisa, para no sonar por todo lo que ya habia.
// La caja avisa por los 'nuevo'; la cocina, por los 'pagado'.
export function pedidosNuevos(anteriores, pedidos, estado = 'nuevo') {
  if (anteriores === null) return [];
  return pedidos.filter((p) => p.estado === estado && !anteriores.has(p.numero)).map((p) => p.numero);
}

// Lo que ve el cliente en su celular mientras espera.
export const ESTADO_CLIENTE = {
  nuevo: 'Esperando el pago',
  pagado: 'Pago confirmado: lo estamos preparando',
  listo: '¡Tu pedido está listo!',
  entregado: 'Entregado. ¡Que lo disfrutes!',
  cancelado: 'Pedido cancelado. Consultá en caja.',
  vencido: 'Venció porque no se pagó a tiempo. Podés hacer otro pedido.',
};

// En los pedidos por link (retiro o envio) el cliente no esta en el local: se le pide escribir por WhatsApp.
// alCadete: envio en efectivo, va a cocina sin pago previo.
export function textoEstado(estado, paraLlevar, alCadete = false) {
  if (alCadete && estado === 'pagado') return 'Lo estamos preparando. Le pagás al cadete cuando te llega.';
  if (paraLlevar && estado === 'cancelado') return 'Pedido cancelado. Escribinos por WhatsApp y lo resolvemos.';
  if (paraLlevar && estado === 'vencido') return 'Venció porque no se confirmó el pago a tiempo. Escribinos por WhatsApp o hacé otro pedido.';
  return ESTADO_CLIENTE[estado];
}

// Estados que ya no cambian: el celular deja de consultar.
export const FINALES = ['entregado', 'cancelado', 'vencido'];

// "Mesa 2", "Retira" o "Envío": a donde va el pedido (para caja y cocina).
export function dondeVa(p) {
  if (p.entrega === 'retiro') return 'Retira';
  if (p.entrega === 'envio') return 'Envío';
  return p.mesas?.nombre ?? '';
}

export function minutosDesde(fechaISO, ahora = Date.now()) {
  return Math.floor((ahora - new Date(fechaISO).getTime()) / 60000);
}

// Totales del dia. Los montos vienen de la base (numeric llega como numero).
export function resumenVentas(pedidos) {
  const r = { cobrado: 0, efectivo: 0, transferencia: 0, cantidadCobrados: 0, sinCobrar: 0, cantidadSinCobrar: 0, anulados: 0 };
  for (const p of pedidos) {
    const monto = Number(p.total);
    if (COBRADOS.includes(p.estado)) {
      r.cobrado += monto;
      r[p.metodo_pago] += monto;
      r.cantidadCobrados += 1;
    } else if (p.estado === 'nuevo') {
      r.sinCobrar += monto;
      r.cantidadSinCobrar += 1;
    } else {
      r.anulados += 1;
    }
  }
  return r;
}

// "2026-11-29" -> desde la medianoche de ese dia (hora de la compu) hasta la siguiente, en formato ISO.
export function rangoDelDia(fecha) {
  const desde = new Date(`${fecha}T00:00:00`);
  const hasta = new Date(desde);
  hasta.setDate(hasta.getDate() + 1);
  return { desde: desde.toISOString(), hasta: hasta.toISOString() };
}

// Fecha de hoy en formato "2026-11-29" (hora de la compu, no UTC).
export function hoy(ahora = new Date()) {
  const dos = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
}
