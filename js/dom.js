// Ayudas de pantalla que usan todas las paginas.
import { partes } from './describir.js';

// Crea un elemento. Los textos van con append, nunca con innerHTML,
// asi un nombre de producto con codigo raro no puede ejecutarse.
export function el(tag, props = {}, ...hijos) {
  const nodo = Object.assign(document.createElement(tag), props);
  nodo.append(...hijos);
  return nodo;
}

// Pitido corto con el parlante, sin archivos de audio (caja y cocina).
export function sonar() {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  osc.frequency.value = 880;
  osc.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.3);
  osc.onended = () => ctx.close();
}

export const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', minimumFractionDigits: 0, maximumFractionDigits: 0,
});

// Iconos dibujados con trazo. Son textos fijos nuestros (nunca datos del usuario),
// por eso aca si se puede usar innerHTML.
const TRAZOS = {
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  volver: '<path d="M15 5l-7 7 7 7"/>',
  campana: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  // seis puntos para agarrar y arrastrar
  arrastrar: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3.5"/>',
  estrella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
};
export function icono(nombre) {
  const span = el('span', { className: 'icono-caja' });
  span.innerHTML = `<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
  return span.firstChild;
}

// Selector [-] n [+]. El numero tambien se puede escribir (para pedir 48 empanadas sin tocar 48 veces).
// paso: de a cuanto suma o resta (6 = de a media docena). Avisa el valor nuevo con alCambiar(n).
export function stepper(valor, min, max, alCambiar, etiqueta, paso = 1) {
  const numero = el('input', { type: 'number', inputMode: 'numeric', min, max, step: paso, ariaLabel: etiqueta });
  const menos = el('button', { type: 'button', ariaLabel: `Restar ${etiqueta}` }, icono('menos'));
  const mas = el('button', { type: 'button', ariaLabel: `Sumar ${etiqueta}` }, icono('mas'));
  const actualizar = () => {
    numero.value = valor;
    menos.disabled = valor <= min;
    mas.disabled = valor >= max;
  };
  const cambiar = (n) => { valor = n; actualizar(); alCambiar(valor); };
  menos.onclick = () => cambiar(Math.max(valor - paso, min));
  mas.onclick = () => cambiar(Math.min(valor + paso, max));
  // Mientras escribe: si el numero ya sirve, se toma al instante.
  numero.oninput = () => {
    const n = Number(numero.value);
    if (numero.value !== '' && Number.isInteger(n) && n >= min && n <= max && n % paso === 0) {
      valor = n;
      menos.disabled = valor <= min;
      mas.disabled = valor >= max;
      alCambiar(valor);
    }
  };
  // Al salir del numero: si quedo vacio o fuera de rango, se acomoda al valor valido mas cercano.
  numero.onchange = () => {
    const n = Math.round(Number(numero.value) / paso) * paso;
    const valido = Math.min(Math.max(Number.isFinite(n) ? n : min, min), max);
    if (valido !== valor) cambiar(valido); else actualizar();
  };
  actualizar();
  return el('div', { className: 'stepper' }, menos, numero, mas);
}

// Lo que eligio el cliente en un producto, una cosa por renglon (caja y cocina):
// "SIN cebolla" en rojo, "CON queso" en verde, la presentacion en negrita. Vacio si no eligio nada.
const MARCAS = { sin: 'SIN', con: 'CON', sabor: 'SABOR', salsas: 'SALSAS' };
export function eleccion(item) {
  const lista = partes(item);
  if (!lista.length) return '';
  return el('div', { className: 'eleccion' }, ...lista.map(({ tipo, texto, pieza }) => el('p', { className: 'e-' + tipo },
    pieza ? el('span', { className: 'pieza' }, pieza) : '',
    MARCAS[tipo] ? el('b', { className: 'marca' }, MARCAS[tipo]) : '',
    texto)));
}
