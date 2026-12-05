// Editor de menu: el dueno cambia precios, fotos y opciones sin entrar a Supabase.
// La cajera puede mirar, pero la base rechaza sus cambios (solo el dueno; ver db/schema.sql 6e).
// Para sacar un producto no se borra: se destilda "Se muestra en el menu" (los pedidos viejos lo nombran).
import { sb, haySesion } from './supabase.js';
import { aplicarPermisos } from './permisos.js';
import { el, pesos } from './dom.js';
import { dibujo } from './dibujos.js';
import { renglones, extrasDeTexto, extrasATexto, presentacionesDeTexto, presentacionesATexto } from './menu-texto.js';

const $ = (id) => document.getElementById(id);
const form = $('editor');
const LISTAS = ['ingredientes', 'aderezos', 'sabores', 'rellenos']; // columnas text[]
let editando = null; // id del producto abierto; null = producto nuevo

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

let hayPiezas = false;

async function dibujar() {
  const { data, error } = await sb.from('productos').select('*').order('categoria').order('nombre');
  if (error) return avisar('No se pudieron cargar los productos. Probá de nuevo.');
  // "Cuantas hamburguesas trae" existe recien con db/cambios/12: sin eso no se muestra ni se guarda.
  hayPiezas = data.some((p) => 'piezas' in p);
  $('campo-piezas').hidden = !hayPiezas;

  $('categorias').replaceChildren(...[...new Set(data.map((p) => p.categoria))].map((c) => el('option', { value: c })));
  // Una seccion por categoria (en orden) y adentro sus productos en grilla: ocupa todo el ancho
  // en la compu y queda en una columna en el celular.
  const categorias = [...new Set(data.map((p) => p.categoria))];
  $('productos').replaceChildren(...categorias.map((cat) => {
    const lista = data.filter((p) => p.categoria === cat);
    return el('section', { className: 'menu-categoria' },
      el('h2', {}, cat, el('span', { className: 'cuenta' }, `${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}`)),
      el('ul', { className: 'menu-grilla' }, ...lista.map((p) => el('li', {},
        el('button', { className: 'fila-producto' + (p.activo ? '' : ' oculto'), onclick: () => abrir(p) },
          el('span', { className: 'miniatura' }, p.foto_url ? el('img', { src: p.foto_url, alt: '', loading: 'lazy' }) : dibujo(p.categoria)),
          el('span', { className: 'texto-opcion' }, p.nombre,
            el('small', {}, [p.activo ? '' : 'No se muestra', p.listo_para_entregar ? 'Listo para entregar' : '']
              .filter(Boolean).join(' · '))),
          el('span', { className: 'extra' }, pesos.format(p.precio)))))));
  }));
}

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
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
  f.nombre.focus({ preventScroll: true });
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

  const { error } = editando === null
    ? await sb.from('productos').insert(datos)
    : await sb.from('productos').update(datos).eq('id', editando);
  if (error) {
    return avisar(error.code === '42501'
      ? 'Solo el dueño puede cambiar el menú. Ingresá en la caja con la cuenta del dueño.'
      : 'No se pudo guardar. Probá de nuevo.');
  }
  avisar(`Guardado: ${datos.nombre}. El cliente lo ve al recargar el menú.`);
  form.hidden = true;
  dibujar();
});

$('cancelar').onclick = () => { form.hidden = true; avisar(''); };
$('nuevo').onclick = () => abrir(null);

if (!(await haySesion())) avisar('Primero ingresá en la caja (Pedidos) y después volvé a esta página.');
else if (await aplicarPermisos('menu')) {
  $('botones').hidden = false;
  dibujar();
}
