import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import {
  agregar, agregarConRellenos, cambiarCantidad, total, cantidadTotal, armarItems,
  validar, precioUnitario, unidadesDe, pasoRellenos, agotada, MAX_POR_LINEA,
} from './carrito.js';
import { detalles, nombrePieza } from './describir.js';
import { el, pesos, stepper, icono } from './dom.js';
import { textoEstado, avisoCliente, FINALES } from './estados.js';
import { estadoAvisos, prepararAvisos, pedirPermiso, notificar } from './avisos.js';
import { linkWhatsApp } from './mesas.js';
import { dibujo } from './dibujos.js';
import { leerOrdenCategorias, ordenarCarta, seVendeEn, leerDestacados } from './orden.js';

const API = SUPABASE_URL + '/rest/v1';
const $ = (id) => document.getElementById(id);

const codigoMesa = new URLSearchParams(location.search).get('mesa');
const CLAVE_GUARDADO = 'carrito:' + codigoMesa;
const CLAVE_TICKET = 'pedido:' + codigoMesa; // el ultimo pedido, para seguir su estado si recarga
let productos = [];
let carrito = [];
let alias = '';
let destacados = []; // id de los productos que van en el carrusel de arriba
let ordenCategorias = []; // como acomodo el dueno las categorias (menu.html)

// La carta como la armo el dueno: solo lo que se vende por este canal (mesa u online), en su orden.
const prepararCarta = (lista) => ordenarCarta(lista.filter((p) => seVendeEn(p, paraLlevar)), ordenCategorias);
let paraLlevar = false; // true: link de Instagram/WhatsApp (retiro o envio), no una mesa
let costoEnvio = 0;
let whatsappLocal = '';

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
  // Si sumo algo, el contador da un saltito: el cliente ve que se agrego.
  if (n > Number($('contador').textContent)) {
    $('contador').classList.remove('salto');
    void $('contador').offsetWidth; // reinicia la animacion si agrega dos veces seguidas
    $('contador').classList.add('salto');
  }
  $('contador').textContent = n;
  $('total-barra').textContent = pesos.format(total(carrito));
}

// ======================= MENU =======================
function precioDesde(p) {
  if (!p.presentaciones.length) return pesos.format(p.precio);
  return 'Desde ' + pesos.format(Math.min(...p.presentaciones.map((x) => Number(x.precio))));
}

// La foto del producto. Sin foto, el dibujo de su categoria: la tarjeta se ve completa igual.
function foto(p, tamano) {
  if (p.foto_url) return el('img', { src: p.foto_url, alt: '', loading: 'lazy', width: tamano, height: tamano });
  return dibujo(p.categoria ?? '');
}

// La categoria que se ve en pantalla queda marcada en la fila de categorias.
let observador = null;
function marcarCategoria(i) {
  for (const b of $('categorias').children) b.ariaCurrent = String(b.dataset.i === String(i));
  // en el celular, la ficha marcada se corre para que se vea
  $('categorias').querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function dibujarMenu() {
  const categorias = [...new Set(productos.map((p) => p.categoria))];

  // Destacados ("Recomendados"): tarjetas grandes con foto que se deslizan. Los elige el dueno
  // en menu.html (config > destacados). Con menos de 2 no se muestran. Van en el orden elegido.
  const elegidos = destacados
    .map((id) => productos.find((p) => p.id === id))
    .filter((p) => p && p.foto_url && !p.sin_stock);
  $('bloque-destacados').hidden = elegidos.length < 2;
  $('destacados').replaceChildren(...elegidos.map((p) =>
    el('button', { className: 'destacado', onclick: () => abrirHoja(p), ariaLabel: `${p.nombre}, ${precioDesde(p)}. Agregar` },
      el('img', { src: p.foto_url, alt: '', width: 280, height: 168 }),
      el('span', { className: 'etiqueta-foto' },
        el('span', { className: 'nombre' }, p.nombre),
        el('span', { className: 'precio' }, precioDesde(p))),
    )));

  // Cada producto es una tarjeta: foto arriba, nombre, y abajo el precio y el "+".
  $('secciones').replaceChildren(...categorias.map((cat, i) => el('section', { className: 'categoria', id: 'cat-' + i },
    el('h2', {}, cat),
    el('div', { className: 'productos' }, ...productos.filter((p) => p.categoria === cat).map((p) =>
      el('button', {
        className: 'producto', onclick: () => abrirHoja(p), disabled: p.sin_stock,
        ariaLabel: p.sin_stock ? `${p.nombre}, sin stock` : `${p.nombre}, ${precioDesde(p)}. Agregar`,
      },
        el('span', { className: 'foto' }, foto(p, 240),
          p.sin_stock ? el('span', { className: 'agotado' }, 'Sin stock') : ''),
        el('span', { className: 'info' },
          el('span', { className: 'nombre' }, p.nombre),
          p.descripcion ? el('span', { className: 'descripcion' }, p.descripcion) : ''),
        el('span', { className: 'pie' },
          el('span', { className: 'precio' }, precioDesde(p)),
          p.sin_stock ? '' : el('span', { className: 'mas' }, icono('mas'))),
      ))),
  )));

  // Fichas de categoria, con la foto del primer producto que tenga. Llevan a su seccion.
  $('categorias').hidden = categorias.length < 2;
  $('categorias').replaceChildren(...categorias.map((cat, i) => {
    const conFoto = productos.find((p) => p.categoria === cat && p.foto_url);
    const ficha = el('button', {
      onclick: () => { marcarCategoria(i); $('cat-' + i).scrollIntoView({ behavior: 'smooth' }); },
    }, foto(conFoto ?? { categoria: cat }, 40), el('span', {}, cat));
    ficha.dataset.i = i;
    return ficha;
  }));
  marcarCategoria(0);

  // Al bajar con el dedo, se marca la categoria que esta arriba de la pantalla.
  observador?.disconnect();
  observador = new IntersectionObserver((vistas) => {
    const arriba = vistas.find((v) => v.isIntersecting);
    if (arriba) marcarCategoria(arriba.target.id.slice(4));
  }, { rootMargin: '-80px 0px -70% 0px' });
  for (const seccion of $('secciones').children) observador.observe(seccion);
}

// ======================= HOJA DE OPCIONES =======================
// Estado de la hoja abierta. "opciones" tiene una entrada por unidad si se personaliza
// cada una por separado; si no, una sola que vale para todas.
// editando: numero de linea del carrito que se esta cambiando (null = producto nuevo).
let hoja = null;

const tieneOpciones = (p) =>
  p.presentaciones.length || p.rellenos.length || p.sabores.length ||
  p.ingredientes.length || p.extras.length || p.aderezos.length;

// Promo con varias hamburguesas (piezas > 1) y algo para sacar: se elige por cada una.
const porPieza = (p) => p.piezas > 1 && p.ingredientes.length > 0;

function opcionNueva(p) {
  const sinStock = p.ingredientes.filter((ing) => agotada(p, ing)); // lo que no hay va sin eso
  return {
    // la primera que haya ya elegida: un toque menos
    presentacion: p.presentaciones.find((x) => !agotada(p, x.nombre))?.nombre ?? null,
    sabor: null,
    rellenos: {},
    quitar: porPieza(p) ? [] : sinStock,
    quitar_piezas: porPieza(p) ? Array.from({ length: p.piezas }, () => [...sinStock]) : null,
    extras: [],
    aderezos: [],
  };
}

// linea: numero de linea del carrito para editarla; sin linea, agrega un producto nuevo.
function abrirHoja(producto, linea = null) {
  hoja = { producto, cantidad: 1, separado: false, opciones: [opcionNueva(producto)], editando: linea };
  if (linea !== null) {
    // Arranca con lo que ya habia elegido. Si mientras tanto algo se termino, se saca
    // (y lo que no hay de ingredientes va "sin"): el cliente elige de nuevo solo eso.
    const l = carrito[linea];
    const hay = (o) => o && !agotada(producto, o);
    hoja.cantidad = l.cantidad;
    hoja.opciones = [{
      presentacion: hay(l.presentacion) ? l.presentacion : null,
      sabor: hay(l.sabor) ? l.sabor : null,
      rellenos: Object.fromEntries(Object.entries(l.rellenos ?? {}).filter(([r]) => hay(r))),
      quitar: [...new Set([...l.quitar, ...opcionNueva(producto).quitar])],
      quitar_piezas: !porPieza(producto) ? null
        : opcionNueva(producto).quitar_piezas.map((sinStock, k) => [...new Set([...(l.quitar_piezas?.[k] ?? []), ...sinStock])]),
      extras: l.extras.filter(hay),
      aderezos: l.aderezos.filter(hay),
    }];
  }
  $('hoja-nombre').textContent = producto.nombre;
  $('hoja-descripcion').textContent = producto.descripcion;
  $('hoja-precio').textContent = precioDesde(producto);
  // Foto grande arriba de la hoja, si el producto tiene.
  $('hoja-foto').hidden = !producto.foto_url;
  $('hoja-foto').replaceChildren(producto.foto_url ? el('img', { src: producto.foto_url, alt: '' }) : '');
  // La cantidad se arma una sola vez: asi no se pierde lo que el cliente esta escribiendo.
  $('hoja-cantidad').replaceChildren(stepper(hoja.cantidad, 1, MAX_POR_LINEA, (n) => {
    hoja.cantidad = n;
    if (hoja.separado) {
      // Si suma una unidad, copia la ultima; si resta, saca la ultima.
      while (hoja.opciones.length < n) hoja.opciones.push(structuredClone(hoja.opciones.at(-1)));
      hoja.opciones.length = n;
    }
    dibujarHoja();
  }, 'cantidad'));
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

  // Con rellenos no hace falta: se reparten entre todo lo pedido.
  if (cantidad > 1 && tieneOpciones(producto) && !producto.rellenos.length) {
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
  actualizarPie();
}

function actualizarPie() {
  const ops = opcionesPorUnidad();
  let error = null;
  if (hoja.producto.rellenos.length) {
    error = validar(hoja.producto, hoja.opciones[0], hoja.cantidad);
  } else {
    ops.some((op, i) => {
      const e = validar(hoja.producto, op);
      if (e) error = hoja.separado ? `${i + 1} de ${hoja.cantidad}: ${e}` : e;
      return e;
    });
  }
  const precio = ops.reduce((s, op) => s + precioUnitario(hoja.producto, op), 0);
  $('agregar').disabled = Boolean(error);
  const accion = hoja.editando === null ? 'Agregar' : 'Guardar';
  $('agregar').textContent = error ?? `${accion} ${hoja.cantidad} · ${pesos.format(precio)}`;
}

$('agregar').onclick = () => {
  try {
    const { producto, editando } = hoja;
    // Al editar, la linea vieja se reemplaza por lo nuevo en el mismo lugar del carrito.
    const antes = editando === null ? carrito : carrito.slice(0, editando);
    const despues = editando === null ? [] : carrito.slice(editando + 1);
    const nuevo = producto.rellenos.length
      ? agregarConRellenos(antes, producto, hoja.opciones[0], hoja.cantidad)
      : agregar(antes, producto, opcionesPorUnidad());
    carrito = [...nuevo, ...despues];
    guardar();
    $('hoja').close();
    if (editando !== null) dibujarCarrito();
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

// sinStock: se ve pero no se puede tocar (lo marco la caja en stock.html).
// Puede ser el texto de la marca; si no, dice "Sin stock".
function opcion(tipo, nombre, texto, extra, marcado, alCambiar, sinStock = false) {
  const input = el('input', { type: tipo, name: nombre, checked: marcado, disabled: Boolean(sinStock) });
  if (sinStock) extra = el('span', { className: 'agotado' }, typeof sinStock === 'string' ? sinStock : 'Sin stock');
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
      }, agotada(producto, p.nombre)))));
  }

  if (producto.rellenos.length) {
    // Se reparten entre todo lo pedido: 3 medias docenas = 18 empanadas.
    const unidades = unidadesDe(producto, op);
    const totalUnidades = unidades * hoja.cantidad;
    const paso = pasoRellenos(unidades);
    const contador = el('span', { className: 'etiqueta obligatorio' });
    const actualizarContador = () => {
      const elegidas = Object.values(op.rellenos).reduce((s, n) => s + n, 0);
      contador.textContent = `${elegidas} de ${totalUnidades}`;
      contador.className = 'etiqueta ' + (elegidas === totalUnidades ? 'completo' : 'obligatorio');
    };
    actualizarContador();
    grupos.push(grupo(totalUnidades === 1 ? 'Relleno' : 'Rellenos', true, [
      paso > 1 ? el('p', { className: 'ayuda-grupo' }, `De a ${paso}: hasta 2 gustos por docena.`) : '',
      ...producto.rellenos.map((r) => el('div', { className: 'opcion relleno' },
        el('span', { className: 'texto-opcion' }, r),
        agotada(producto, r)
          ? el('span', { className: 'agotado' }, 'Sin stock')
          : stepper(op.rellenos[r] ?? 0, 0, totalUnidades, (n) => {
            op.rellenos[r] = n;
            actualizarContador();
            actualizarPie();
          }, r, paso))),
    ], contador));
  }

  if (producto.sabores.length) {
    // En las promos con gaseosa se aclara de que es el sabor.
    const titulo = producto.categoria !== 'Bebidas' && /gaseosa/i.test(producto.nombre) ? 'Sabor de la gaseosa' : 'Sabor';
    grupos.push(grupo(titulo, true, producto.sabores.map((s) =>
      opcion('radio', 'sabor-' + i, s, '', op.sabor === s, () => { op.sabor = s; actualizarPie(); }, agotada(producto, s)))));
  }

  if (op.quitar_piezas) {
    // Promo de 2 hamburguesas: "Hamburguesa 1: ¿le sacamos algo?", "Hamburguesa 2: ...".
    op.quitar_piezas.forEach((lista, k) => {
      grupos.push(grupo(`${nombrePieza(producto.nombre, k + 1)}: ¿le sacamos algo?`, false, producto.ingredientes.map((ing) =>
        opcion('checkbox', `quitar-${i}-${k}`, 'Sin ' + ing, '', lista.includes(ing), (m) => {
          op.quitar_piezas[k] = alternar(op.quitar_piezas[k], ing, m);
          actualizarPie();
        }, agotada(producto, ing) && 'No hay hoy'))));
    });
  } else if (producto.ingredientes.length) {
    // Un ingrediente sin stock queda marcado "Sin ..." y no se puede destildar.
    grupos.push(grupo('¿Le sacamos algo?', false, producto.ingredientes.map((ing) =>
      opcion('checkbox', 'quitar-' + i, 'Sin ' + ing, '', op.quitar.includes(ing), (m) => {
        op.quitar = alternar(op.quitar, ing, m);
        actualizarPie();
      }, agotada(producto, ing) && 'No hay hoy'))));
  }

  if (producto.extras.length) {
    grupos.push(grupo('Extras', false, producto.extras.map((x) =>
      opcion('checkbox', 'extra-' + i, x.nombre, '+ ' + pesos.format(x.precio), op.extras.includes(x.nombre), (m) => {
        op.extras = alternar(op.extras, x.nombre, m);
        actualizarPie();
      }, agotada(producto, x.nombre)))));
  }

  if (producto.aderezos.length) {
    grupos.push(grupo('Aderezos y salsas', false, producto.aderezos.map((a) =>
      opcion('checkbox', 'aderezo-' + i, a, 'Sin cargo', op.aderezos.includes(a), (m) => {
        op.aderezos = alternar(op.aderezos, a, m);
        actualizarPie();
      }, agotada(producto, a)))));
  }

  return el('section', { className: 'bloque' }, titulo ? el('h3', {}, titulo) : '', ...grupos);
}

// ======================= CARRITO =======================
// ======================= RETIRO O ENVIO (solo link "para llevar") =======================
const entrega = () => document.querySelector('input[name=entrega]:checked').value;
const esEnvio = () => paraLlevar && entrega() === 'envio';
const totalFinal = () => total(carrito) + (esEnvio() ? costoEnvio : 0);

// Al elegir envio aparece la direccion y hasta donde llega el envio.
// En efectivo se le paga al cadete; en retiro, en la caja.
function actualizarEntrega() {
  $('datos-envio').hidden = !esEnvio();
  $('zonas').hidden = !esEnvio() || !$('zonas').textContent;
  $('direccion').required = esEnvio();
  if (paraLlevar) $('texto-efectivo').textContent = esEnvio() ? 'Le pagás al cadete cuando lo recibis!' : 'Pagás en la caja al retirar';
  $('nota-pago').hidden = esEnvio() && metodoPago() === 'efectivo'; // ese va directo a cocina
  $('linea-envio').hidden = !esEnvio() || !costoEnvio;
  $('linea-envio').textContent = `Incluye envío: ${pesos.format(costoEnvio)}`;
  $('total').textContent = pesos.format(totalFinal());
  // El boton lleva el total en negrita, a la derecha (como "Ver pedido").
  $('confirmar').replaceChildren(el('span', {}, 'Confirmar pedido'), el('strong', { id: 'total-confirmar' }, pesos.format(totalFinal())));
}
for (const r of document.querySelectorAll('input[name=entrega], input[name=pago]')) r.onchange = actualizarEntrega;

// Que tiene mal una linea del carrito (algo que se termino), o null si esta bien.
function problemaLinea(l) {
  const p = productos.find((x) => x.id === l.producto_id);
  if (!p || p.sin_stock) return 'Sin stock. Sacalo del pedido.';
  return validar(p, l, p.rellenos.length ? l.cantidad : 1);
}

function dibujarCarrito() {
  if (carrito.length === 0) return mostrar('vista-menu');
  $('lineas').replaceChildren(...carrito.map((l, i) => {
    const producto = productos.find((p) => p.id === l.producto_id);
    const hay = producto && !producto.sin_stock;
    const problema = problemaLinea(l);
    const subtotal = el('span', { className: 'subtotal' }, pesos.format(l.unitario * l.cantidad));
    // Con rellenos la cantidad se cambia en "Editar", porque hay que repartirlos de nuevo.
    const cantidad = hay && !producto.rellenos.length
      ? stepper(l.cantidad, 0, MAX_POR_LINEA, (n) => {
        carrito = cambiarCantidad(carrito, i, n - carrito[i].cantidad);
        guardar();
        if (n === 0) return dibujarCarrito();
        subtotal.textContent = pesos.format(l.unitario * n);
        actualizarEntrega();
      }, l.nombre)
      : el('button', { className: 'texto quitar', onclick: () => {
        carrito = carrito.filter((_, j) => j !== i);
        guardar();
        dibujarCarrito();
      } }, 'Quitar');
    return el('li', {},
      el('span', { className: 'miniatura' }, foto(producto ?? { categoria: '' }, 64)),
      el('span', { className: 'nombre' }, l.nombre),
      subtotal,
      el('span', { className: 'detalle' }, detalles(l).join(' · ') || pesos.format(l.unitario) + ' c/u'),
      problema ? el('span', { className: 'problema' }, problema) : '',
      hay && tieneOpciones(producto)
        ? el('button', { className: 'texto editar', onclick: () => abrirHoja(producto, i), ariaLabel: `Editar ${l.nombre}` }, 'Editar')
        : '',
      cantidad);
  }));
  actualizarEntrega();
}

// Si la base avisa que algo se termino, se vuelve a pedir el menu para mostrar que falta.
async function recargarProductos() {
  try {
    productos = prepararCarta(await api('/productos?select=*&order=id'));
    dibujarMenu();
    dibujarCarrito();
  } catch {
    // sin señal: queda el aviso de la base
  }
}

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
  if (!transferencia && esEnvio()) return `Ya lo estamos preparando. Le pagás ${monto} en efectivo al cadete cuando lo recibas!`;
  if (!transferencia) return `Pagá ${monto} en la caja al retirar, diciendo tu número.`;
  return whatsappLocal
    ? `Transferí ${monto} y mandá el comprobante por WhatsApp. Lo preparamos cuando se confirma el pago.`
    : `Transferí ${monto}. Te escribimos por WhatsApp para confirmar el pago y empezamos a prepararlo.`;
}

$('confirmar').onclick = async () => {
  // Datos del cliente (solo para llevar): el navegador marca lo que falta.
  if (carrito.some(problemaLinea)) {
    avisar('Hay algo que se terminó. Revisá lo marcado en rojo en tu pedido.');
    return scrollTo(0, 0);
  }
  if (paraLlevar && !['cliente', 'telefono', 'direccion'].every((id) => $(id).reportValidity())) return;
  $('confirmar').disabled = true; // evita mandar el pedido dos veces
  avisar('');
  try {
    const pedido = { p_codigo_mesa: codigoMesa, p_items: armarItems(carrito), p_metodo_pago: metodoPago() };
    if (paraLlevar) {
      Object.assign(pedido, {
        p_entrega: entrega(), p_cliente: $('cliente').value, p_telefono: $('telefono').value,
        p_direccion: esEnvio() ? $('direccion').value : null,
      });
    }
    const numero = await api('/rpc/crear_pedido', { method: 'POST', body: JSON.stringify(pedido) });
    const transferencia = metodoPago() === 'transferencia';
    const ticket = { numero, transferencia, texto: instrucciones(transferencia, pesos.format(totalFinal())),
      alCadete: esEnvio() && !transferencia };
    localStorage.setItem(CLAVE_TICKET, JSON.stringify(ticket));
    carrito = [];
    guardar();
    mostrarTicket(ticket);
  } catch (e) {
    avisar(`No se pudo enviar el pedido: ${e.message}. Si sigue fallando, pedí en caja.`);
    scrollTo(0, 0);
    if (e.message.includes('Sin stock')) recargarProductos();
  } finally {
    $('confirmar').disabled = false;
  }
};

// ======================= PEDIDO ENVIADO Y SU ESTADO =======================
// Lo que el cliente tiene que hacer va resaltado: el monto en una caja mostaza y las acciones
// ("Pagá", "Transferí", "decí tu número"...) en negrita. El resto queda en texto comun.
const MONTO = /^\$\s?\d[\d.]*\d$/; // "$ 14.500", sin el punto final
const CLAVES = /(\$\s?\d[\d.]*\d|[Pp]agá|Transferí|Acercate a la caja|Le pagás|en efectivo al cadete|en la caja al retirar|mostrá el comprobante en caja|mandá el comprobante por WhatsApp|decí tu número|diciendo tu número)/;
function resaltar(texto) {
  return texto.split(CLAVES).filter(Boolean).map((parte) => {
    if (MONTO.test(parte)) return el('strong', { className: 'monto' }, parte);
    return CLAVES.test(parte) ? el('strong', {}, parte) : parte;
  });
}

let numeroSeguido = null; // el pedido cuyo estado se consulta (el ultimo)
function mostrarTicket({ numero, transferencia, texto, alCadete }) {
  $('numero').textContent = numero;
  $('instrucciones').hidden = false; // se vuelve a ocultar cuando el pedido ya esta pagado
  $('instrucciones').replaceChildren(...resaltar(texto));
  $('alias-listo').hidden = !transferencia;
  if (transferencia) cajaAlias($('alias-listo'));
  const wa = paraLlevar && transferencia ? linkWhatsApp(whatsappLocal, `Hola, mando el comprobante del pedido N° ${numero}`) : '';
  $('whatsapp-local').hidden = !wa;
  $('whatsapp-local').href = wa;
  $('whatsapp-local').textContent = 'Mandar el comprobante por WhatsApp';
  mostrar('vista-listo');
  prepararAvisos();
  mostrarAvisos();
  numeroSeguido = numero;
  seguirEstado(numero, alCadete);
}

// Debajo del estado: el boton para que el celular avise cuando cambia el pedido.
// Si este navegador no tiene avisos o el cliente los bloqueo, no se muestra nada.
function mostrarAvisos() {
  const estado = estadoAvisos();
  $('avisos').hidden = !['se-puede', 'activos'].includes(estado);
  $('activar-avisos').hidden = estado !== 'se-puede';
  $('texto-avisos').hidden = estado !== 'activos';
  $('texto-avisos').textContent = 'Te avisamos en este celular cuando cambie tu pedido. Dejá esta página abierta: podés usar otras apps.';
}
$('activar-avisos').prepend(icono('campana'));
$('activar-avisos').onclick = async () => {
  await pedirPermiso();
  mostrarAvisos();
};

// Pregunta a la base cada 15 s como va el pedido, hasta que termina (entregado, cancelado o vencido).
// shortcut: consulta repetida en vez de tiempo real (el visitante no puede leer pedidos); alcanza para un local chico.
async function seguirEstado(numero, alCadete) {
  if (numero !== numeroSeguido) return; // ya hizo otro pedido: se sigue ese
  try {
    const estado = await api('/rpc/estado_pedido', {
      method: 'POST', body: JSON.stringify({ p_codigo_mesa: codigoMesa, p_numero: numero }),
    });
    if (numero !== numeroSeguido) return; // mientras esperaba, hizo otro pedido
    if (!estado) return localStorage.removeItem(CLAVE_TICKET); // ya no existe: no hay nada que seguir
    if (estado === 'listo' && $('estado-pedido').dataset.estado !== 'listo') navigator.vibrate?.(400);
    // Cambio desde lo ultimo que vio: si esta en otra app o con la pantalla apagada, le llega el aviso.
    const ticket = JSON.parse(localStorage.getItem(CLAVE_TICKET) ?? 'null');
    const aviso = avisoCliente(ticket?.visto, estado, numero, paraLlevar, alCadete);
    if (aviso && document.hidden) notificar(aviso, numero).catch(() => {});
    if (ticket && ticket.visto !== estado) localStorage.setItem(CLAVE_TICKET, JSON.stringify({ ...ticket, visto: estado }));
    if (FINALES.includes(estado)) $('avisos').hidden = true;
    $('estado-pedido').hidden = false;
    $('estado-pedido').dataset.estado = estado; // para el color
    $('estado-pedido').textContent = textoEstado(estado, paraLlevar, alCadete);
    // Ya pago (o ya no se puede pagar): las instrucciones de pago, el alias y el comprobante no van mas.
    // Envio en efectivo: se dejan, porque todavia le tiene que pagar al cadete.
    if (estado !== 'nuevo' && !alCadete) {
      $('instrucciones').hidden = true;
      $('alias-listo').hidden = true;
      $('whatsapp-local').hidden = true;
    }
    // Entregado: unos segundos con el "que lo disfrutes" y vuelve solo al menu, listo para otro pedido.
    if (estado === 'entregado') {
      setTimeout(() => {
        localStorage.removeItem(CLAVE_TICKET);
        location.reload();
      }, 5000);
      return;
    }
    if (FINALES.includes(estado)) {
      $('otro-pedido').hidden = false;
      // Cancelado o vencido en un pedido por link: boton para escribirle al local.
      const wa = paraLlevar && estado !== 'entregado'
        ? linkWhatsApp(whatsappLocal, `Hola, consulto por mi pedido cancelado N° ${numero}`) : '';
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
  setTimeout(() => seguirEstado(numero, alCadete), 15000);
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
      api('/config?select=clave,valor&clave=in.(alias_transferencia,nombre_local,destacados,costo_envio,whatsapp_local,zonas_envio,orden_categorias)'),
      api('/rpc/es_para_llevar', { method: 'POST', body: JSON.stringify({ p_codigo_mesa: codigoMesa }) }),
    ]);
    if (paraLlevar === null) {
      $('cargando').hidden = true;
      return avisar('Este QR no es válido. Pedí en caja.');
    }
    const valor = (clave) => config.find((c) => c.clave === clave)?.valor ?? '';
    alias = valor('alias_transferencia');
    destacados = leerDestacados(valor('destacados'));
    ordenCategorias = leerOrdenCategorias(valor('orden_categorias'));
    productos = prepararCarta(productos);
    costoEnvio = Number(valor('costo_envio')) || 0;
    whatsappLocal = valor('whatsapp_local');
    if (paraLlevar) {
      $('entrega').hidden = false;
      $('bajada').textContent = 'Pedí para retirar o con envío';
      if (costoEnvio) $('texto-envio').textContent = `Envío ${pesos.format(costoEnvio)}`;
      // config > zonas_envio: hasta donde llega el envio. Se muestra al elegir envio.
      const zonas = valor('zonas_envio').split(',').map((z) => z.trim()).filter(Boolean);
      if (zonas.length) {
        const lista = new Intl.ListFormat('es', { type: 'conjunction' }).format(zonas); // "A, B y C"
        $('zonas').textContent = `Llegamos hasta ${lista}. Si estás más lejos, elegí retiro en el local.`;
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
