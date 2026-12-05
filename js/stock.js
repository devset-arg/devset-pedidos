// Stock: la cajera marca lo que se terminó, el producto entero o una opción
// (un relleno, un sabor, una salsa, un ingrediente...). El cliente lo ve como "Sin stock".
import { sb, haySesion } from './supabase.js';
import { aplicarPermisos } from './permisos.js';
import { el } from './dom.js';

const $ = (id) => document.getElementById(id);
let productos = [];
const abiertas = new Set(); // categorias que la cajera abrio (siguen abiertas al volver a dibujar)

// Para buscar sin importar mayusculas ni tildes: "Jamón" lo encuentra "jamon".
const normal = (texto) => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

// Las opciones de cada producto, en el orden en que las ve el cliente.
const GRUPOS = [
  ['Presentaciones', (p) => p.presentaciones.map((x) => x.nombre)],
  ['Rellenos', (p) => p.rellenos],
  ['Sabores', (p) => p.sabores],
  ['Ingredientes', (p) => p.ingredientes],
  ['Extras', (p) => p.extras.map((x) => x.nombre)],
  ['Aderezos y salsas', (p) => p.aderezos],
];

// Guarda un cambio. Si la base no lo acepta, vuelve todo a como estaba.
async function guardar(p, cambios, casilla) {
  const antes = { sin_stock: p.sin_stock, opciones_sin_stock: p.opciones_sin_stock };
  Object.assign(p, cambios);
  dibujarResumen();
  const { error } = await sb.from('productos').update(cambios).eq('id', p.id);
  if (error) {
    Object.assign(p, antes);
    casilla.checked = !casilla.checked;
    dibujarResumen();
    return avisar(`No se pudo cambiar ${p.nombre}. Probá de nuevo.`);
  }
  avisar('');
  dibujarGenerales(); // por si con este cambio una opcion quedo sin stock en todos
}

// Arriba de todo: lo que falta ahora, para verlo de un vistazo.
function dibujarResumen() {
  const faltantes = productos
    .filter((p) => p.sin_stock || p.opciones_sin_stock.length)
    .map((p) => el('li', {}, el('strong', {}, p.nombre), ': ',
      p.sin_stock ? 'todo el producto' : p.opciones_sin_stock.join(', ')));
  $('faltantes').replaceChildren(...(faltantes.length ? faltantes : [el('li', {}, 'Hay de todo.')]));
}

// Opciones que se repiten en varios productos (Doble, Cheddar, Coca-Cola...): se marcan de una sola vez.
function dibujarGenerales() {
  const usos = new Map(); // nombre de la opcion -> productos que la tienen
  for (const p of productos) {
    for (const [, opciones] of GRUPOS) {
      for (const nombre of opciones(p)) {
        if (!usos.has(nombre)) usos.set(nombre, new Set());
        usos.get(nombre).add(p);
      }
    }
  }
  const repetidas = [...usos].filter(([, lista]) => lista.size > 1).sort(([a], [b]) => a.localeCompare(b, 'es'));
  $('generales').hidden = !repetidas.length;
  $('generales-chips').replaceChildren(...repetidas.map(([nombre, lista]) => {
    const todos = [...lista];
    const casilla = el('input', { type: 'checkbox', checked: todos.every((p) => p.opciones_sin_stock.includes(nombre)) });
    casilla.onchange = () => marcarEnTodos(nombre, todos, casilla.checked);
    return el('label', { className: 'chip' }, casilla, el('span', {}, nombre), el('small', {}, `en ${todos.length}`));
  }));
}

// Marca (o desmarca) una opcion en todos los productos que la tienen, y vuelve a leer todo.
async function marcarEnTodos(nombre, lista, sinStock) {
  const resultados = await Promise.all(lista.map((p) => {
    const opciones = sinStock
      ? [...new Set([...p.opciones_sin_stock, nombre])]
      : p.opciones_sin_stock.filter((n) => n !== nombre);
    return sb.from('productos').update({ opciones_sin_stock: opciones }).eq('id', p.id);
  }));
  await dibujar();
  if (resultados.some((r) => r.error)) avisar(`No se pudo cambiar "${nombre}" en todos los productos. Probá de nuevo.`);
}

function tarjeta(p) {
  const todo = el('input', { type: 'checkbox', checked: p.sin_stock });
  todo.onchange = () => guardar(p, { sin_stock: todo.checked }, todo);

  const grupos = GRUPOS.map(([titulo, opciones]) => {
    const nombres = opciones(p);
    if (!nombres.length) return '';
    return el('div', { className: 'stock-grupo' },
      el('h3', {}, titulo),
      el('div', { className: 'chips' }, ...nombres.map((nombre) => {
        const casilla = el('input', { type: 'checkbox', checked: p.opciones_sin_stock.includes(nombre) });
        casilla.onchange = () => guardar(p, {
          opciones_sin_stock: casilla.checked
            ? [...p.opciones_sin_stock, nombre]
            : p.opciones_sin_stock.filter((n) => n !== nombre),
        }, casilla);
        return el('label', { className: 'chip' }, casilla, el('span', {}, nombre));
      })));
  });

  const articulo = el('article', { className: 'stock-producto' },
    el('label', { className: 'opcion stock-todo' },
      el('span', { className: 'texto-opcion' }, p.nombre),
      el('span', { className: 'extra' }, 'Sin stock todo'),
      todo),
    ...grupos);
  // Lo que encuentra el buscador: el nombre y todas sus opciones.
  articulo.dataset.buscar = normal([p.nombre, p.categoria, ...GRUPOS.flatMap(([, opciones]) => opciones(p))].join(' '));
  return articulo;
}

// Buscador: deja solo los productos que tienen lo escrito (en el nombre o en una opcion),
// abre sus categorias y marca las fichas que coinciden. Vacio: vuelve como estaba.
function filtrar() {
  const buscado = normal($('buscar').value.trim());
  for (const categoria of document.querySelectorAll('.stock-categoria')) {
    let hay = 0;
    for (const articulo of categoria.querySelectorAll('.stock-producto')) {
      articulo.hidden = Boolean(buscado) && !articulo.dataset.buscar.includes(buscado);
      if (!articulo.hidden) hay += 1;
      for (const chip of articulo.querySelectorAll('.chip')) {
        chip.classList.toggle('coincide', Boolean(buscado) && normal(chip.textContent).includes(buscado));
      }
    }
    categoria.hidden = Boolean(buscado) && !hay;
    categoria.open = buscado ? hay > 0 : abiertas.has(categoria.dataset.categoria);
  }
  $('sin-resultados').hidden = !buscado || Boolean(document.querySelector('.stock-categoria:not([hidden])'));
}

async function dibujar() {
  const { data, error } = await sb.from('productos')
    .select('id, nombre, categoria, sin_stock, opciones_sin_stock, presentaciones, rellenos, sabores, ingredientes, extras, aderezos')
    .eq('activo', true).order('categoria').order('nombre');
  if (error) return avisar('No se pudieron cargar los productos. Probá de nuevo.');
  productos = data;

  $('ayuda').hidden = false;
  $('resumen').hidden = false;
  dibujarResumen();
  dibujarGenerales();
  // Una fila plegable por categoria (cerradas de entrada); la flecha la abre y muestra sus productos.
  const categorias = [...new Set(productos.map((p) => p.categoria))];
  $('productos').replaceChildren(...categorias.map((cat) => {
    const lista = productos.filter((p) => p.categoria === cat);
    const faltan = lista.filter((p) => p.sin_stock || p.opciones_sin_stock.length).length;
    const plegable = el('details', { className: 'stock-categoria', open: abiertas.has(cat) },
      el('summary', {},
        el('span', { className: 'nombre-categoria' }, cat),
        el('span', { className: 'cuenta' }, `${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}`),
        faltan ? el('span', { className: 'faltan' }, `${faltan} con faltantes`) : ''),
      el('div', { className: 'stock-lista' }, ...lista.map(tarjeta)));
    plegable.dataset.categoria = cat;
    // Solo cuenta lo que abre la cajera, no lo que abre el buscador.
    plegable.querySelector('summary').onclick = () => {
      if (!$('buscar').value) plegable.open ? abiertas.delete(cat) : abiertas.add(cat);
    };
    return plegable;
  }));
  $('buscador').hidden = false;
  filtrar();
}

$('buscar').oninput = filtrar;

if (!(await haySesion())) avisar('Primero ingresá en la caja (Pedidos) y después volvé a esta página.');
else if (await aplicarPermisos('stock')) dibujar();
