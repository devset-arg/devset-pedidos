import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import {
  agregar, cambiarCantidad, total, cantidadTotal, armarItems,
  validar, precioUnitario, unidadesDe, MAX_POR_LINEA,
} from './carrito.js';
import { detalles } from './describir.js';
import { el, pesos, stepper, icono } from './dom.js';
import { textoEstado, FINALES } from './estados.js';
import { linkWhatsApp } from './mesas.js';

const API = SUPABASE_URL + '/rest/v1';
const $ = (id) => document.getElementById(id);

const codigoMesa = new URLSearchParams(location.search).get('mesa');
const CLAVE_GUARDADO = 'carrito:' + codigoMesa;
const CLAVE_TICKET = 'pedido:' + codigoMesa; // el ultimo pedido, para seguir su estado si recarga
let productos = [];
let carrito = [];
let alias = '';
let destacados = []; // id de los productos que van en el carrusel de arriba
let paraLlevar = false; // true: link de Instagram/WhatsApp (retiro o envio), no una mesa
let costoEnvio = 0;
let whatsappLocal = '';
let zonas = []; // localidades con envio (config > zonas_envio); vacio = no se pregunta
let ubicacion = null; // 'lat,lng' si el cliente la compartio

// Llama a Supabase. Si falla, tira un error con el mensaje que manda la base.
async function api(ruta, opciones = {}) {
  const r = await fetch(API + ruta, {
    ...opciones,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
  });
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error(datos?.message || 'Error de conexión');
  return datos;
}

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

function mostrar(vista) {
  for (const id of ['vista-menu', 'vista-carrito', 'vista-listo']) $(id).hidden = id !== vista;
  scrollTo(0, 0);
}

// El carrito se guarda en el celular por si el cliente recarga la pagina sin querer.
// shortcut: si cambian los precios, el carrito guardado muestra el precio viejo (la base cobra el nuevo); se limpia al confirmar.
function guardar() {
  sessionStorage.setItem(CLAVE_GUARDADO, JSON.stringify(carrito));
  const n = cantidadTotal(carrito);
  $('barra').hidden = n === 0;
  $('contador').textContent = n;
  $('total-barra').textContent = pesos.format(total(carrito));
}

// ======================= MENU =======================
function precioDesde(p) {
  if (!p.presentaciones.length) return pesos.format(p.precio);
  return 'Desde ' + pesos.format(Math.min(...p.presentaciones.map((x) => Number(x.precio))));
}

// El "+" tomate (o "Sin stock"). Si el producto tiene foto, va sobre la esquina de la foto.
function fotoYMas(p) {
  const mas = p.sin_stock
    ? el('span', { className: 'agotado' }, 'Sin stock')
    : el('span', { className: 'mas' }, icono('mas'));
  if (!p.foto_url) return mas;
  return el('span', { className: 'foto' },
    el('img', { src: p.foto_url, alt: '', loading: 'lazy', width: 104, height: 104 }), mas);
}

function dibujarMenu() {
  const categorias = [...new Set(productos.map((p) => p.categoria))];

  // Destacados: tarjetas grandes con foto que se deslizan. Los elige el local en
  // config > destacados, con los id separados por coma (ej. "3,4,5"). Con menos de 2 no se muestran.
  // Van en el mismo orden en que se escribieron en config.
  const elegidos = destacados
    .map((id) => productos.find((p) => p.id === id))
    .filter((p) => p && p.foto_url && !p.sin_stock);
  $('destacados').hidden = elegidos.length < 2;
  $('destacados').replaceChildren(...elegidos.map((p) =>
    el('button', { className: 'destacado', onclick: () => abrirHoja(p), ariaLabel: `${p.nombre}, ${precioDesde(p)}. Agregar` },
      el('img', { src: p.foto_url, alt: '', width: 300, height: 190 }),
      el('span', { className: 'etiqueta-foto' },
        el('span', { className: 'nombre' }, p.nombre),
        el('span', { className: 'precio' }, precioDesde(p))),
    )));

  $('secciones').replaceChildren(...categorias.map((cat, i) => el('section', { className: 'categoria', id: 'cat-' + i },
    el('h2', {}, cat),
    el('div', { className: 'productos' }, ...productos.filter((p) => p.categoria === cat).map((p) =>
      el('button', {
        className: 'producto', onclick: () => abrirHoja(p), disabled: p.sin_stock,
        ariaLabel: p.sin_stock ? `${p.nombre}, sin stock` : `${p.nombre}, ${precioDesde(p)}. Agregar`,
      },
        el('span', { className: 'info' },
          el('span', { className: 'nombre' }, p.nombre),
          p.descripcion ? el('span', { className: 'descripcion' }, p.descripcion) : '',
          el('span', { className: 'precio' }, precioDesde(p)),
        ),
        fotoYMas(p),
      ))),
  )));

  // Botones de categoria: llevan a su seccion.
  $('categorias').hidden = categorias.length < 2;
  $('categorias').replaceChildren(...categorias.map((cat, i) => el('button', {
    onclick: (e) => {
      for (const b of $('categorias').children) b.ariaCurrent = 'false';
      e.currentTarget.ariaCurrent = 'true';
      $('cat-' + i).scrollIntoView({ behavior: 'smooth' });
    },
  }, cat)));
  $('categorias').firstChild?.setAttribute('aria-current', 'true');
}

// ======================= HOJA DE OPCIONES =======================
// Estado de la hoja abierta. "opciones" tiene una entrada por unidad si se personaliza
// cada una por separado; si no, una sola que vale para todas.
let hoja = null;

const tieneOpciones = (p) =>
  p.presentaciones.length || p.rellenos.length || p.sabores.length ||
  p.ingredientes.length || p.extras.length || p.aderezos.length;

function opcionNueva(p) {
  return {
    presentacion: p.presentaciones[0]?.nombre ?? null, // la primera ya elegida: un toque menos
    sabor: null,
    rellenos: {},
    quitar: [],
    extras: [],
    aderezos: [],
  };
}

function abrirHoja(producto) {
  hoja = { producto, cantidad: 1, separado: false, opciones: [opcionNueva(producto)] };
  $('hoja-nombre').textContent = producto.nombre;
  $('hoja-descripcion').textContent = producto.descripcion;
  // Foto grande arriba de la hoja, si el producto tiene.
  $('hoja-foto').hidden = !producto.foto_url;
  $('hoja-foto').replaceChildren(producto.foto_url ? el('img', { src: producto.foto_url, alt: '' }) : '');
  dibujarHoja();
  $('hoja').showModal();
  $('hoja').scrollTop = 0;
}

$('cerrar-hoja').append(icono('cerrar'));
$('cerrar-hoja').onclick = () => $('hoja').close();
$('seguir').append(icono('volver'), 'Seguir pidiendo');
// Tocar afuera de la hoja tambien la cierra.
$('hoja').addEventListener('click', (e) => { if (e.target === $('hoja')) $('hoja').close(); });

// Las opciones de cada unidad: si no se personaliza, todas usan la primera.
const opcionesPorUnidad = () =>
  hoja.separado ? hoja.opciones : Array(hoja.cantidad).fill(hoja.opciones[0]);

function dibujarHoja() {
  const { producto, cantidad, separado } = hoja;
  const scroll = $('hoja').scrollTop;
  const cuerpo = [];

  if (cantidad > 1 && tieneOpciones(producto)) {
    const casilla = el('input', { type: 'checkbox', checked: separado });
    casilla.onchange = () => {
      hoja.separado = casilla.checked;
      // Al separar, cada unidad arranca con lo que ya se habia elegido.
      hoja.opciones = hoja.separado
        ? Array.from({ length: hoja.cantidad }, () => structuredClone(hoja.opciones[0]))
        : [hoja.opciones[0]];
      dibujarHoja();
    };
    cuerpo.push(el('label', { className: 'interruptor' },
      el('span', {}, 'Elegir distinto para cada una', el('small', {}, `Por ejemplo, una sin cebolla y otra con queso`)),
      casilla));
  }

  if (separado) {
    hoja.opciones.forEach((op, i) => cuerpo.push(bloque(producto, op, `${i + 1} de ${cantidad}`, i)));
  } else if (tieneOpciones(producto)) {
    cuerpo.push(bloque(producto, hoja.opciones[0], '', 0));
  }

  $('hoja-cuerpo').replaceChildren(...cuerpo);
  $('hoja').scrollTop = scroll;

  $('hoja-cantidad').replaceChildren(stepper(cantidad, 1, MAX_POR_LINEA, (n) => {
    hoja.cantidad = n;
    if (hoja.separado) {
      // Si suma una unidad, copia la ultima; si resta, saca la ultima.
      while (hoja.opciones.length < n) hoja.opciones.push(structuredClone(hoja.opciones.at(-1)));
      hoja.opciones.length = n;
    }
    dibujarHoja();
  }, 'cantidad'));

  actualizarPie();
}

function actualizarPie() {
  const ops = opcionesPorUnidad();
  let error = null;
  ops.some((op, i) => {
    const e = validar(hoja.producto, op);
    if (e) error = hoja.separado ? `${i + 1} de ${hoja.cantidad}: ${e}` : e;
    return e;
  });
  const precio = ops.reduce((s, op) => s + precioUnitario(hoja.producto, op), 0);
  $('agregar').disabled = Boolean(error);
  $('agregar').textContent = error ?? `Agregar ${hoja.cantidad} · ${pesos.format(precio)}`;
}

$('agregar').onclick = () => {
  try {
    carrito = agregar(carrito, hoja.producto, opcionesPorUnidad());
    guardar();
    $('hoja').close();
  } catch (e) {
    $('agregar').textContent = e.message;
  }
};

// ---- Piezas de la hoja ----
function grupo(titulo, obligatorio, filas, etiqueta) {
  return el('fieldset', { className: 'grupo' },
    el('legend', { className: 'grupo-titulo' }, el('h4', {}, titulo),
      etiqueta ?? el('span', { className: 'etiqueta' + (obligatorio ? ' obligatorio' : '') }, obligatorio ? 'Obligatorio' : 'Opcional')),
    ...filas);
}

function opcion(tipo, nombre, texto, extra, marcado, alCambiar) {
  const input = el('input', { type: tipo, name: nombre, checked: marcado });
  input.onchange = () => alCambiar(input.checked);
  return el('label', { className: 'opcion' },
    input, el('span', { className: 'texto-opcion' }, texto), extra ? el('span', { className: 'extra' }, extra) : '');
}

// Agrega o saca un valor de una lista segun la casilla.
const alternar = (lista, valor, marcado) => (marcado ? [...lista, valor] : lista.filter((v) => v !== valor));

function bloque(producto, op, titulo, i) {
  const grupos = [];

  if (producto.presentaciones.length) {
    grupos.push(grupo('Presentación', true, producto.presentaciones.map((p) =>
      opcion('radio', 'presentacion-' + i, p.nombre, pesos.format(p.precio), op.presentacion === p.nombre, () => {
        op.presentacion = p.nombre;
        op.rellenos = {}; // cambian las unidades: se vuelve a repartir
        dibujarHoja();
      }))));
  }

  if (producto.rellenos.length) {
    const unidades = unidadesDe(producto, op);
    const contador = el('span', { className: 'etiqueta obligatorio' });
    const actualizarContador = () => {
      const elegidas = Object.values(op.rellenos).reduce((s, n) => s + n, 0);
      contador.textContent = `${elegidas} de ${unidades}`;
      contador.className = 'etiqueta ' + (elegidas === unidades ? 'completo' : 'obligatorio');
    };
    actualizarContador();
    grupos.push(grupo(unidades === 1 ? 'Relleno' : 'Rellenos', true, producto.rellenos.map((r) =>
      el('div', { className: 'opcion relleno' },
        el('span', { className: 'texto-opcion' }, r),
        stepper(op.rellenos[r] ?? 0, 0, unidades, (n) => {
          op.rellenos[r] = n;
          actualizarContador();
          actualizarPie();
        }, r))), contador));
  }

  if (producto.sabores.length) {
    grupos.push(grupo('Sabor', true, producto.sabores.map((s) =>
      opcion('radio', 'sabor-' + i, s, '', op.sabor === s, () => { op.sabor = s; actualizarPie(); }))));
  }

  if (producto.ingredientes.length) {
    grupos.push(grupo('¿Le sacamos algo?', false, producto.ingredientes.map((ing) =>
      opcion('checkbox', 'quitar-' + i, 'Sin ' + ing, '', op.quitar.includes(ing), (m) => {
        op.quitar = alternar(op.quitar, ing, m);
        actualizarPie();
      }))));
  }

  if (producto.extras.length) {
    grupos.push(grupo('Extras', false, producto.extras.map((x) =>
      opcion('checkbox', 'extra-' + i, x.nombre, '+ ' + pesos.format(x.precio), op.extras.includes(x.nombre), (m) => {
        op.extras = alternar(op.extras, x.nombre, m);
        actualizarPie();
      }))));
  }

  if (producto.aderezos.length) {
    grupos.push(grupo('Aderezos y salsas', false, producto.aderezos.map((a) =>
      opcion('checkbox', 'aderezo-' + i, a, 'Sin cargo', op.aderezos.includes(a), (m) => {
        op.aderezos = alternar(op.aderezos, a, m);
        actualizarPie();
      }))));
  }

  return el('section', { className: 'bloque' }, titulo ? el('h3', {}, titulo) : '', ...grupos);
}

// ======================= CARRITO =======================
// ======================= RETIRO O ENVIO (solo link "para llevar") =======================
const entrega = () => document.querySelector('input[name=entrega]:checked').value;
const esEnvio = () => paraLlevar && entrega() === 'envio';
const totalFinal = () => total(carrito) + (esEnvio() ? costoEnvio : 0);

// El envio se paga por transferencia: sin pago previo no se puede cobrar antes de cocinar.
function actualizarEntrega() {
  $('datos-envio').hidden = !esEnvio();
  $('direccion').required = esEnvio();
  $('localidad').required = esEnvio() && zonas.length > 0;
  $('pago-efectivo').disabled = esEnvio();
  if (esEnvio()) document.querySelector('input[name=pago][value=transferencia]').checked = true;
  $('linea-envio').hidden = !esEnvio() || !costoEnvio;
  $('linea-envio').textContent = `Incluye envío: ${pesos.format(costoEnvio)}`;
  $('total').textContent = pesos.format(totalFinal());
  $('confirmar').textContent = `Confirmar pedido · ${pesos.format(totalFinal())}`;
}
for (const r of document.querySelectorAll('input[name=entrega]')) r.onchange = actualizarEntrega;

function dibujarCarrito() {
  if (carrito.length === 0) return mostrar('vista-menu');
  $('lineas').replaceChildren(...carrito.map((l, i) => el('li', {},
    el('span', { className: 'nombre' }, l.nombre),
    el('span', { className: 'subtotal' }, pesos.format(l.unitario * l.cantidad)),
    el('span', { className: 'detalle' }, detalles(l).join(' · ') || pesos.format(l.unitario) + ' c/u'),
    stepper(l.cantidad, 0, MAX_POR_LINEA, (n) => {
      carrito = cambiarCantidad(carrito, i, n - l.cantidad);
      guardar();
      dibujarCarrito();
    }, l.nombre),
  )));
  actualizarEntrega();
}

// Ubicacion del celular (opcional). Si el cliente no da permiso, alcanza con la direccion.
function estadoUbicacion(texto) { $('estado-ubicacion').textContent = texto; }
$('ubicacion').onclick = () => {
  if (!navigator.geolocation) return estadoUbicacion('Tu celular no permite compartir la ubicación. Escribí bien la dirección.');
  estadoUbicacion('Buscando tu ubicación...');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      ubicacion = `${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`;
      $('ubicacion').textContent = 'Ubicación agregada · Actualizar';
      estadoUbicacion('Listo. Igual revisá que la dirección esté bien escrita.');
    },
    () => estadoUbicacion('No pudimos tomar tu ubicación. No pasa nada: escribí bien la dirección.'),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
  );
};

// La direccion que se guarda lleva la localidad elegida al final.
const direccionCompleta = () => [$('direccion').value.trim(), $('localidad').value].filter(Boolean).join(', ');

const metodoPago = () => document.querySelector('input[name=pago]:checked').value;

$('ver-carrito').onclick = () => { avisar(''); dibujarCarrito(); mostrar('vista-carrito'); };
$('seguir').onclick = () => mostrar('vista-menu');

function cajaAlias(contenedor) {
  const boton = el('button', { className: 'oscuro', onclick: async () => {
    try {
      await navigator.clipboard.writeText(alias);
      boton.textContent = 'Copiado';
    } catch {
      boton.textContent = 'Copialo a mano';
    }
  } }, 'Copiar');
  contenedor.replaceChildren(el('div', {}, el('span', {}, 'Alias para transferir'), el('strong', {}, alias)), boton);
}

// Que tiene que hacer el cliente para pagar, segun donde esta y como paga.
function instrucciones(transferencia, monto) {
  if (!paraLlevar) {
    return transferencia
      ? `Transferí ${monto} y mostrá el comprobante en caja diciendo tu número.`
      : `Acercate a la caja, decí tu número y pagá ${monto}.`;
  }
  if (!transferencia) return `Pagá ${monto} en la caja al retirar, diciendo tu número. Lo preparamos cuando pagás.`;
  return whatsappLocal
    ? `Transferí ${monto} y mandá el comprobante por WhatsApp. Lo preparamos cuando se confirma el pago.`
    : `Transferí ${monto}. Te escribimos por WhatsApp para confirmar el pago y empezamos a prepararlo.`;
}

$('confirmar').onclick = async () => {
  // Datos del cliente (solo para llevar): el navegador marca lo que falta.
  if (paraLlevar && !['cliente', 'telefono', 'localidad', 'direccion'].every((id) => $(id).reportValidity())) return;
  $('confirmar').disabled = true; // evita mandar el pedido dos veces
  avisar('');
  try {
    const pedido = { p_codigo_mesa: codigoMesa, p_items: armarItems(carrito), p_metodo_pago: metodoPago() };
    if (paraLlevar) {
      Object.assign(pedido, {
        p_entrega: entrega(), p_cliente: $('cliente').value, p_telefono: $('telefono').value,
        p_direccion: esEnvio() ? direccionCompleta() : null,
        p_ubicacion: esEnvio() ? ubicacion : null,
      });
    }
    const numero = await api('/rpc/crear_pedido', { method: 'POST', body: JSON.stringify(pedido) });
    const transferencia = metodoPago() === 'transferencia';
    const ticket = { numero, transferencia, texto: instrucciones(transferencia, pesos.format(totalFinal())) };
    localStorage.setItem(CLAVE_TICKET, JSON.stringify(ticket));
    carrito = [];
    guardar();
    mostrarTicket(ticket);
  } catch (e) {
    avisar(`No se pudo enviar el pedido: ${e.message}. Si sigue fallando, pedí en caja.`);
    scrollTo(0, 0);
  } finally {
    $('confirmar').disabled = false;
  }
};

// ======================= PEDIDO ENVIADO Y SU ESTADO =======================
function mostrarTicket({ numero, transferencia, texto }) {
  $('numero').textContent = numero;
  $('instrucciones').textContent = texto;
  $('alias-listo').hidden = !transferencia;
  if (transferencia) cajaAlias($('alias-listo'));
  const wa = paraLlevar && transferencia ? linkWhatsApp(whatsappLocal, `Hola, mando el comprobante del pedido N° ${numero}`) : '';
  $('whatsapp-local').hidden = !wa;
  $('whatsapp-local').href = wa;
  $('whatsapp-local').textContent = 'Mandar el comprobante por WhatsApp';
  mostrar('vista-listo');
  seguirEstado(numero);
}

// Pregunta a la base cada 15 s como va el pedido, hasta que termina (entregado, cancelado o vencido).
// shortcut: consulta repetida en vez de tiempo real (el visitante no puede leer pedidos); alcanza para un local chico.
async function seguirEstado(numero) {
  try {
    const estado = await api('/rpc/estado_pedido', {
      method: 'POST', body: JSON.stringify({ p_codigo_mesa: codigoMesa, p_numero: numero }),
    });
    if (!estado) return localStorage.removeItem(CLAVE_TICKET); // ya no existe: no hay nada que seguir
    if (estado === 'listo' && $('estado-pedido').dataset.estado !== 'listo') navigator.vibrate?.(400);
    $('estado-pedido').hidden = false;
    $('estado-pedido').dataset.estado = estado; // para el color
    $('estado-pedido').textContent = textoEstado(estado, paraLlevar);
    if (FINALES.includes(estado)) {
      $('otro-pedido').hidden = false;
      // Cancelado o vencido en un pedido por link: boton para escribirle al local.
      const wa = paraLlevar && estado !== 'entregado'
        ? linkWhatsApp(whatsappLocal, `Hola, consulto por mi pedido N° ${numero}`) : '';
      if (wa) {
        $('whatsapp-local').href = wa;
        $('whatsapp-local').textContent = 'Escribinos por WhatsApp';
      }
      $('whatsapp-local').hidden = !wa;
      return;
    }
  } catch {
    // Sin señal: se vuelve a probar en el proximo intento; queda el ultimo estado conocido.
  }
  setTimeout(() => seguirEstado(numero), 15000);
}

$('otro-pedido').onclick = () => {
  localStorage.removeItem(CLAVE_TICKET);
  location.reload(); // vuelve al menu limpio y corta las consultas del pedido anterior
};

// ======================= INICIO =======================
async function iniciar() {
  if (!codigoMesa) {
    $('cargando').hidden = true;
    avisar('Este QR no es válido. Pedí en caja.');
    return;
  }
  try {
    let config;
    [productos, config, paraLlevar] = await Promise.all([
      api('/productos?select=*&order=id'),
      api('/config?select=clave,valor&clave=in.(alias_transferencia,nombre_local,destacados,costo_envio,whatsapp_local,zonas_envio)'),
      api('/rpc/es_para_llevar', { method: 'POST', body: JSON.stringify({ p_codigo_mesa: codigoMesa }) }),
    ]);
    if (paraLlevar === null) {
      $('cargando').hidden = true;
      return avisar('Este QR no es válido. Pedí en caja.');
    }
    const valor = (clave) => config.find((c) => c.clave === clave)?.valor ?? '';
    alias = valor('alias_transferencia');
    destacados = valor('destacados').split(',').map(Number);
    costoEnvio = Number(valor('costo_envio')) || 0;
    whatsappLocal = valor('whatsapp_local');
    if (paraLlevar) {
      $('entrega').hidden = false;
      $('bajada').textContent = 'Pedí para retirar o con envío';
      $('texto-efectivo').textContent = 'Pagás en la caja al retirar';
      zonas = valor('zonas_envio').split(',').map((z) => z.trim()).filter(Boolean);
      const lista = new Intl.ListFormat('es', { type: 'conjunction' }).format(zonas); // "A, B y C"
      $('texto-envio').textContent = [
        zonas.length ? `Solo a ${lista}` : '',
        costoEnvio ? `Envío ${pesos.format(costoEnvio)}` : '',
        'se paga por transferencia',
      ].filter(Boolean).join(' · ');
      if (zonas.length) {
        $('zonas').hidden = false;
        $('zonas').textContent = `Hacemos envíos solo a ${lista}.`;
        $('campo-localidad').hidden = false;
        $('localidad').replaceChildren(el('option', { value: '' }, 'Elegí tu localidad'),
          ...zonas.map((z) => el('option', { value: z }, z)));
      }
    }
    if (valor('nombre_local')) {
      $('nombre-local').textContent = valor('nombre_local');
      document.title = valor('nombre_local') + ' - Hacé tu pedido';
    }
    $('cargando').hidden = true;
    dibujarMenu();
    // Si habia un carrito guardado (recargo la pagina), se recupera solo si sus productos siguen.
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE_GUARDADO) ?? '[]');
    carrito = guardado.filter((l) => productos.some((p) => p.id === l.producto_id));
    guardar();
    // Si ya habia hecho un pedido (recargo o volvio desde Instagram), se sigue mostrando su estado.
    const ticket = JSON.parse(localStorage.getItem(CLAVE_TICKET) ?? 'null');
    if (ticket) mostrarTicket(ticket);
  } catch {
    $('cargando').hidden = true;
    avisar('No pudimos cargar el menú. Pedí en caja.');
  }
}

iniciar();
