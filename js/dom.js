// Ayudas de pantalla que usan todas las paginas.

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
};
export function icono(nombre) {
  const span = el('span', { className: 'icono-caja' });
  span.innerHTML = `<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
  return span.firstChild;
}

// Selector [-] n [+]. Avisa el valor nuevo con alCambiar(n).
export function stepper(valor, min, max, alCambiar, etiqueta) {
  const numero = el('output', { ariaLive: 'polite' });
  const menos = el('button', { type: 'button', ariaLabel: `Restar ${etiqueta}` }, icono('menos'));
  const mas = el('button', { type: 'button', ariaLabel: `Sumar ${etiqueta}` }, icono('mas'));
  const actualizar = () => {
    numero.textContent = valor;
    menos.disabled = valor <= min;
    mas.disabled = valor >= max;
  };
  menos.onclick = () => { valor -= 1; actualizar(); alCambiar(valor); };
  mas.onclick = () => { valor += 1; actualizar(); alCambiar(valor); };
  actualizar();
  return el('div', { className: 'stepper' }, menos, numero, mas);
}
