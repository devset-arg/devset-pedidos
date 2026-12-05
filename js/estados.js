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

// Los botones de cada pedido. Uno rapido (bebidas, postres) se entrega en el momento:
// al cobrarlo pasa directo a "entregado" y sale del tablero (queda en Ventas), asi no confunde.
export function accionesDe(p) {
  if (p.estado === 'nuevo' && esRapido(p)) {
    return [{ texto: 'Cobrado y entregado', estado: 'entregado' }, { texto: 'Cancelar', estado: 'cancelado' }];
  }
  return ACCIONES[p.estado];
}

// Orden dentro de cada columna: primero los rapidos (se entregan en un momento), despues por numero.
export function ordenar(pedidos) {
  return [...pedidos].sort((a, b) => Number(esRapido(b)) - Number(esRapido(a)) || a.numero - b.numero);
}

// Lo que llevan los mozos apenas se paga (bebidas, postres) en un pedido de mesa que tambien tiene comida.
// En un pedido "rapido" no hace falta: todo es para llevar ya. En retiro y envio tampoco: no hay mozos,
// la bebida sale junto con la comida (y un envio en efectivo todavia no esta pago).
export function paraLosMozos(p) {
  return p.entrega !== 'mesa' || esRapido(p) ? [] : p.items.filter((i) => i.sin_cocina);
}

// Pedido cobrado con comida en cocina y bebidas o postres que los mozos todavia no llevaron:
// esas cosas se muestran aparte, en "Listos", para entregarlas ya.
export function mozosPendientes(p) {
  return p.estado === 'pagado' && !p.mozos_entregado ? paraLosMozos(p) : [];
}

// Pedidos hechos antes de marcar "sin_cocina" en cada linea: se completa con los productos
// que hoy son "listo para entregar" (ids). Asi la caja los separa igual.
export function completarSinCocina(pedidos, idsListos) {
  return pedidos.map((p) => ({
    ...p,
    items: p.items.map((i) => ({ ...i, sin_cocina: Boolean(i.sin_cocina || (i.producto_id != null && idsListos.has(i.producto_id))) })),
  }));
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

// Mensaje de WhatsApp que la caja le manda al cliente de un pedido por link, segun como va.
// total: el monto ya escrito ("$ 14.500"). Sin telefono, o en un estado sin novedad, devuelve ''.
export function mensajeCliente(p, total) {
  if (!p.telefono || !['pagado', 'listo'].includes(p.estado)) return '';
  const hola = `Hola ${p.cliente}`;
  const cadete = p.entrega === 'envio' && p.metodo_pago === 'efectivo' ? ` Tené ${total} en efectivo para pagarle al cadete.` : '';
  if (p.estado === 'pagado') {
    return cadete
      ? `${hola}, recibimos tu pedido N° ${p.numero} y ya lo estamos preparando.${cadete}`
      : `${hola}, confirmamos el pago de tu pedido N° ${p.numero}. Ya lo estamos preparando.`;
  }
  return p.entrega === 'envio'
    ? `${hola}, tu pedido N° ${p.numero} ya está listo y sale con el cadete.${cadete}`
    : `${hola}, tu pedido N° ${p.numero} ya está listo. Podés pasar a retirarlo.`;
}

// Notificacion para el celular del cliente cuando su pedido cambia de estado.
// anterior: el ultimo estado que ya vio (undefined = recien empieza a seguirlo: no avisa).
// Entregado no avisa: ya lo tiene en la mano.
export function avisoCliente(anterior, estado, numero, paraLlevar, alCadete = false) {
  if (!anterior || anterior === estado || ['nuevo', 'entregado'].includes(estado)) return null;
  return { titulo: `Pedido N° ${numero}`, texto: textoEstado(estado, paraLlevar, alCadete) };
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

// Calendario de Ventas. mes: "2026-12". Devuelve los casilleros del mes empezando el lunes:
// null para los huecos del principio y "2026-12-04" para cada dia.
export function casillerosDelMes(mes) {
  const [anio, numero] = mes.split('-').map(Number);
  const huecos = (new Date(anio, numero - 1, 1).getDay() + 6) % 7; // lunes = 0
  const dias = new Date(anio, numero, 0).getDate();
  return [...Array(huecos).fill(null),
    ...Array.from({ length: dias }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`)];
}

// Mes anterior o siguiente: "2026-01" + -1 = "2025-12".
export function otroMes(mes, salto) {
  const [anio, numero] = mes.split('-').map(Number);
  const fecha = new Date(anio, numero - 1 + salto, 1);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
}

// Cuantos pedidos cobrados hubo cada dia (hora de la compu): "2026-12-04" -> 12.
export function ventasPorDia(pedidos) {
  const cuenta = new Map();
  for (const p of pedidos) {
    if (!COBRADOS.includes(p.estado)) continue;
    const dia = hoy(new Date(p.creado));
    cuenta.set(dia, (cuenta.get(dia) ?? 0) + 1);
  }
  return cuenta;
}
