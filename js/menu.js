// Menu: el dueno arma la pagina principal del cliente sin entrar a Supabase.
// - Arrastra categorias y productos para ordenarlos (como los ve el cliente).
// - Cambia nombre y precio ahi mismo; "Editar" abre todo lo demas (foto, opciones...).
// - Mesa / Online: donde se vende cada producto (o una categoria entera).
// - La estrella lo pone en "Recomendados" (las tarjetas grandes de arriba).
// La cajera puede mirar, pero la base rechaza sus cambios (solo el dueno; ver db/schema.sql 6e).
// Para sacar un producto no se borra: se destilda "Se vende" (los pedidos viejos lo nombran).
import { sb, haySesion } from './supabase.js';
import { aplicarPermisos } from './permisos.js';
import { el, pesos, icono } from './dom.js';
import { dibujo } from './dibujos.js';
import { renglones, extrasDeTexto, extrasATexto, presentacionesDeTexto, presentacionesATexto } from './menu-texto.js';
import { leerOrdenCategorias, categoriasEnOrden, ordenarCarta, leerDestacados } from './orden.js';

const $ = (id) => document.getElementById(id);
const form = $('editor');
const LISTAS = ['ingredientes', 'aderezos', 'sabores', 'rellenos']; // columnas text[]
let editando = null; // id del producto abierto; null = producto nuevo

let productos = [];
let ordenCategorias = [];
let destacados = [];
let esDueno = false;
let hayPiezas = false; // db/cambios/12
let hayCarta = false; // db/cambios/14: orden, en_mesa, en_link y config editable

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

// Guarda un cambio de un producto. Si la base no lo acepta, avisa y vuelve a dibujar como estaba.
async function guardarProducto(p, cambios, texto) {
  const antes = { ...p };
  Object.assign(p, cambios);
  const { error } = await sb.from('productos').update(cambios).eq('id', p.id);
  if (error) {
    Object.assign(p, antes);
    dibujar();
    return avisar(error.code === '42501' ? 'Solo el dueño puede cambiar el menú.' : `No se pudo guardar ${p.nombre}. Probá de nuevo.`);
  }
  avisar(texto ?? '');
}

async function guardarConfig(clave, valor) {
  const { error } = await sb.from('config').update({ valor }).eq('clave', clave);
  if (error) {
    avisar('No se pudo guardar. Si sigue, falta correr db/cambios/14-pagina-principal.sql en Supabase.');
    cargar();
    return false;
  }
  return true;
}

// ---------- Arrastrar para ordenar ----------
// Sirve con mouse y con el dedo (pointer events). Se agarra desde el asa (los seis puntos).
// Con el teclado: foco en el asa y flechas arriba/abajo. alSoltar() guarda el orden nuevo.
function ordenable(contenedor, selectorItem, selectorAsa, alSoltar) {
  const items = () => [...contenedor.children].filter((x) => x.matches(selectorItem));
  contenedor.addEventListener('pointerdown', (e) => {
    const asa = e.target.closest(selectorAsa);
    const item = asa?.closest(selectorItem);
    if (!asa || item?.parentElement !== contenedor || asa.disabled) return;
    e.preventDefault();
    const inicio = items().indexOf(item);
    item.classList.add('arrastrando');
    // Se escucha en toda la pagina: al mover la tarjeta en la lista el navegador suelta la
    // "captura" del asa, y el soltar tiene que llegar igual.
    const mover = (ev) => {
      // Cerca del borde de la pantalla, se desliza sola para poder llevarlo lejos.
      if (ev.clientY < 80) scrollBy(0, -14);
      else if (ev.clientY > innerHeight - 80) scrollBy(0, 14);
      const debajo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(selectorItem);
      if (!debajo || debajo === item || debajo.parentElement !== contenedor) return;
      const lista = items();
      const antes = lista.indexOf(debajo) < lista.indexOf(item);
      contenedor.insertBefore(item, antes ? debajo : debajo.nextSibling);
    };
    const soltar = () => {
      document.removeEventListener('pointermove', mover);
      document.removeEventListener('pointerup', soltar);
      document.removeEventListener('pointercancel', soltar);
      item.classList.remove('arrastrando');
      if (items().indexOf(item) !== inicio) alSoltar();
    };
    document.addEventListener('pointermove', mover);
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
  });
  contenedor.addEventListener('keydown', (e) => {
    const asa = e.target.closest(selectorAsa);
    const item = asa?.closest(selectorItem);
    if (!asa || item?.parentElement !== contenedor) return;
    const lista = items();
    const i = lista.indexOf(item);
    if (['ArrowUp', 'ArrowLeft'].includes(e.key) && i > 0) contenedor.insertBefore(item, lista[i - 1]);
    else if (['ArrowDown', 'ArrowRight'].includes(e.key) && i < lista.length - 1) contenedor.insertBefore(item, lista[i + 1].nextSibling);
    else return;
    e.preventDefault();
    asa.focus();
    alSoltar();
  });
}

const asa = (clase, etiqueta) => el('button', { type: 'button', className: 'asa ' + clase, ariaLabel: etiqueta, disabled: !esDueno || !hayCarta }, icono('arrastrar'));

// Boton que se prende y se apaga (Mesa, Online).
function interruptor(texto, prendido, alCambiar, clase = '') {
  const boton = el('button', { type: 'button', className: 'interruptor-chico ' + clase, disabled: !esDueno || !hayCarta }, texto);
  boton.setAttribute('aria-pressed', String(prendido));
  boton.onclick = () => alCambiar(boton.getAttribute('aria-pressed') !== 'true');
  return boton;
}

// ---------- Dibujar ----------
function tarjeta(p) {
  const nombre = el('input', { className: 'en-linea nombre', value: p.nombre, maxLength: 80, ariaLabel: 'Nombre', disabled: !esDueno });
  nombre.onchange = () => {
    const nuevo = nombre.value.trim();
    if (!nuevo) { nombre.value = p.nombre; return; }
    guardarProducto(p, { nombre: nuevo }, `Guardado: ${nuevo}`);
  };
  // Con presentaciones (unidad, docena) el precio va en cada una: se cambia en "Editar".
  const conPresentaciones = p.presentaciones?.length > 0;
  const precio = conPresentaciones
    ? el('span', { className: 'precio-fijo' }, 'Desde ' + pesos.format(Math.min(...p.presentaciones.map((x) => x.precio))))
    : el('input', { className: 'en-linea precio', type: 'number', min: 0, step: 1, inputMode: 'numeric', value: p.precio, ariaLabel: `Precio de ${p.nombre}`, disabled: !esDueno });
  if (!conPresentaciones) {
    precio.onchange = () => {
      const n = Number(precio.value);
      if (precio.value === '' || !Number.isInteger(n) || n < 0) { precio.value = p.precio; return; }
      guardarProducto(p, { precio: n }, `Guardado: ${p.nombre} a ${pesos.format(n)}`);
    };
  }

  const estrella = el('button', { type: 'button', className: 'estrella', disabled: !esDueno || !hayCarta, ariaLabel: `Recomendado: ${p.nombre}` }, icono('estrella'));
  estrella.setAttribute('aria-pressed', String(destacados.includes(p.id)));
  estrella.onclick = () => alternarDestacado(p.id);

  const articulo = el('li', { className: 'menu-producto' + (p.activo ? '' : ' oculto') },
    asa('asa-producto', `Mover ${p.nombre}`),
    el('span', { className: 'miniatura' }, p.foto_url ? el('img', { src: p.foto_url, alt: '', loading: 'lazy' }) : dibujo(p.categoria)),
    el('div', { className: 'menu-producto-datos' },
      nombre,
      el('div', { className: 'campo-precio' }, conPresentaciones ? '' : el('span', { ariaHidden: 'true' }, '$'), precio),
      p.activo ? '' : el('small', { className: 'no-se-vende' }, 'No se vende (se cambia en Editar)')),
    el('div', { className: 'menu-producto-acciones' },
      hayCarta ? el('div', { className: 'canales' },
        interruptor('Mesa', p.en_mesa, (v) => guardarProducto(p, { en_mesa: v }).then(dibujar)),
        interruptor('Online', p.en_link, (v) => guardarProducto(p, { en_link: v }).then(dibujar))) : '',
      el('div', { className: 'fila-acciones' },
        hayCarta ? estrella : '',
        el('button', { type: 'button', className: 'editar', onclick: () => abrir(p) }, icono('lapiz'), 'Editar'))));
  articulo.dataset.id = p.id;
  return articulo;
}

function seccion(cat) {
  const lista = productos.filter((p) => p.categoria === cat);
  const todos = (campo) => lista.every((p) => p[campo]);
  // Mesa / Online de la categoria: prende o apaga todos sus productos de una vez.
  const canal = (texto, campo) => interruptor(texto, todos(campo), async (v) => {
    const cambios = lista.filter((p) => p[campo] !== v);
    const resultados = await Promise.all(cambios.map((p) => sb.from('productos').update({ [campo]: v }).eq('id', p.id)));
    if (resultados.some((r) => r.error)) avisar('No se pudo cambiar toda la categoría. Probá de nuevo.');
    else { cambios.forEach((p) => { p[campo] = v; }); avisar(''); }
    dibujar();
  }, 'de-categoria');

  const grilla = el('ul', { className: 'menu-grilla' }, ...lista.map(tarjeta));
  ordenable(grilla, '.menu-producto', '.asa-producto', () => guardarOrdenProductos(grilla));
  const parte = el('section', { className: 'menu-categoria' },
    el('div', { className: 'menu-categoria-cabecera' },
      asa('asa-categoria', `Mover la categoría ${cat}`),
      el('h2', {}, cat, el('span', { className: 'cuenta' }, `${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}`)),
      hayCarta ? el('div', { className: 'canales' }, canal('Mesa', 'en_mesa'), canal('Online', 'en_link')) : ''),
    grilla);
  parte.dataset.categoria = cat;
  return parte;
}

function dibujarRecomendados() {
  $('recomendados').hidden = !hayCarta;
  const elegidos = destacados.map((id) => productos.find((p) => p.id === id)).filter(Boolean);
  $('lista-recomendados').replaceChildren(...(elegidos.length ? elegidos.map((p) => {
    const item = el('li', { className: 'recomendado' + (p.foto_url ? '' : ' sin-foto') },
      asa('asa-recomendado', `Mover ${p.nombre}`),
      el('span', { className: 'miniatura' }, p.foto_url ? el('img', { src: p.foto_url, alt: '' }) : dibujo(p.categoria)),
      el('span', { className: 'recomendado-nombre' }, p.nombre, p.foto_url ? '' : el('small', {}, 'Sin foto: no se muestra')),
      el('button', { type: 'button', className: 'quitar-recomendado', ariaLabel: `Sacar ${p.nombre} de Recomendados`, disabled: !esDueno, onclick: () => alternarDestacado(p.id) }, icono('cerrar')));
    item.dataset.id = p.id;
    return item;
  }) : [el('li', { className: 'vacio' }, 'Tocá la estrella de un producto para ponerlo acá.')]));
}

function dibujar() {
  const categorias = categoriasEnOrden(productos, ordenCategorias);
  $('categorias').replaceChildren(...categorias.map((c) => el('option', { value: c })));
  dibujarRecomendados();
  $('productos').replaceChildren(...categorias.map(seccion));
}

// ---------- Guardar el orden ----------
async function guardarOrdenProductos(grilla) {
  const ids = [...grilla.children].map((li) => Number(li.dataset.id));
  const cambios = ids.map((id, i) => ({ p: productos.find((x) => x.id === id), orden: i + 1 }))
    .filter(({ p, orden }) => p.orden !== orden);
  const resultados = await Promise.all(cambios.map(({ p, orden }) => sb.from('productos').update({ orden }).eq('id', p.id)));
  if (resultados.some((r) => r.error)) { avisar('No se pudo guardar el orden. Probá de nuevo.'); return cargar(); }
  cambios.forEach(({ p, orden }) => { p.orden = orden; });
  productos = ordenarCarta(productos, ordenCategorias);
  avisar('Orden guardado. El cliente lo ve al recargar el menú.');
}

async function guardarOrdenCategorias() {
  const nuevo = [...$('productos').children].map((s) => s.dataset.categoria);
  if (await guardarConfig('orden_categorias', JSON.stringify(nuevo))) {
    ordenCategorias = nuevo;
    avisar('Orden de las categorías guardado.');
  }
}

async function guardarRecomendados(lista) {
  if (await guardarConfig('destacados', lista.join(','))) {
    destacados = lista;
    dibujarRecomendados();
    for (const tarjetaProducto of document.querySelectorAll('.menu-producto')) {
      tarjetaProducto.querySelector('.estrella')?.setAttribute('aria-pressed', String(lista.includes(Number(tarjetaProducto.dataset.id))));
    }
  }
}

const alternarDestacado = (id) => guardarRecomendados(destacados.includes(id) ? destacados.filter((x) => x !== id) : [...destacados, id]);

ordenable($('productos'), '.menu-categoria', '.asa-categoria', guardarOrdenCategorias);
ordenable($('lista-recomendados'), '.recomendado', '.asa-recomendado',
  () => guardarRecomendados([...$('lista-recomendados').children].map((li) => Number(li.dataset.id))));

// ---------- Cargar ----------
async function cargar() {
  const [{ data, error }, config] = await Promise.all([
    sb.from('productos').select('*').order('id'),
    sb.from('config').select('clave, valor').in('clave', ['destacados', 'orden_categorias']),
  ]);
  if (error) return avisar('No se pudieron cargar los productos. Probá de nuevo.');
  const valor = (clave) => config.data?.find((c) => c.clave === clave)?.valor ?? '';
  // Columnas nuevas: sin la migracion que las agrega, esas partes no se muestran ni se guardan.
  hayPiezas = data.some((p) => 'piezas' in p);
  hayCarta = data.some((p) => 'en_mesa' in p);
  $('campo-piezas').hidden = !hayPiezas;
  if (!hayCarta && esDueno) avisar('Para ordenar arrastrando, elegir Recomendados y Mesa/Online, falta correr db/cambios/14-pagina-principal.sql en Supabase.');
  ordenCategorias = leerOrdenCategorias(valor('orden_categorias'));
  destacados = leerDestacados(valor('destacados'));
  productos = ordenarCarta(data, ordenCategorias);
  dibujar();
}

// ---------- Editor completo (dialogo) ----------
function abrir(p) {
  editando = p?.id ?? null;
  $('editor-titulo').textContent = p ? `Editar: ${p.nombre}` : 'Producto nuevo';
  const f = form.elements;
  f.nombre.value = p?.nombre ?? '';
  f.categoria.value = p?.categoria ?? '';
  f.precio.value = p?.precio ?? '';
  f.descripcion.value = p?.descripcion ?? '';
  f.foto_url.value = p?.foto_url ?? '';
  f.activo.checked = p?.activo ?? true;
  f.listo_para_entregar.checked = p?.listo_para_entregar ?? false;
  f.piezas.value = p?.piezas ?? 1;
  for (const c of LISTAS) f[c].value = (p?.[c] ?? []).join('\n');
  f.extras.value = extrasATexto(p?.extras ?? []);
  f.presentaciones.value = presentacionesATexto(p?.presentaciones ?? []);
  $('dialogo-editor').showModal();
  f.nombre.focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = form.elements;
  let datos;
  try {
    datos = {
      nombre: f.nombre.value.trim(),
      categoria: f.categoria.value.trim(),
      precio: Number(f.precio.value),
      descripcion: f.descripcion.value.trim(),
      foto_url: f.foto_url.value.trim(),
      activo: f.activo.checked,
      listo_para_entregar: f.listo_para_entregar.checked,
      ...(hayPiezas ? { piezas: Math.min(Math.max(Math.round(Number(f.piezas.value) || 1), 1), 6) } : {}),
      extras: extrasDeTexto(f.extras.value),
      presentaciones: presentacionesDeTexto(f.presentaciones.value),
    };
    for (const c of LISTAS) datos[c] = renglones(f[c].value);
  } catch (error) {
    return avisar(error.message); // un extra o presentacion mal escrito: no se guarda nada
  }
  // Un producto nuevo va al final de su categoria.
  if (editando === null && hayCarta) {
    datos.orden = Math.max(0, ...productos.filter((p) => p.categoria === datos.categoria).map((p) => p.orden ?? 0)) + 1;
  }

  const { error } = editando === null
    ? await sb.from('productos').insert(datos)
    : await sb.from('productos').update(datos).eq('id', editando);
  if (error) {
    return avisar(error.code === '42501'
      ? 'Solo el dueño puede cambiar el menú. Ingresá en la caja con la cuenta del dueño.'
      : 'No se pudo guardar. Probá de nuevo.');
  }
  avisar(`Guardado: ${datos.nombre}. El cliente lo ve al recargar el menú.`);
  $('dialogo-editor').close();
  cargar();
});

$('cancelar').onclick = () => { $('dialogo-editor').close(); avisar(''); };
$('nuevo').onclick = () => abrir(null);

if (!(await haySesion())) avisar('Primero ingresá en la caja (Pedidos) y después volvé a esta página.');
else if (await aplicarPermisos('menu')) {
  // Solo el dueno cambia el menu (lo controla la base); los demas lo ven sin poder tocar.
  const { data } = await sb.auth.getSession();
  esDueno = data.session?.user?.app_metadata?.rol === 'dueno';
  $('botones').hidden = !esDueno;
  if (!esDueno) avisar('Solo el dueño puede cambiar el menú. Acá lo ves como está.');
  cargar();
}
