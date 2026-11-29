// Ayudas de pantalla que usan todas las paginas.

// Crea un elemento. Los textos van con append, nunca con innerHTML,
// asi un nombre de producto con codigo raro no puede ejecutarse.
export function el(tag, props = {}, ...hijos) {
  const nodo = Object.assign(document.createElement(tag), props);
  nodo.append(...hijos);
  return nodo;
}

export const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', minimumFractionDigits: 0, maximumFractionDigits: 0,
});

// Selector [-] n [+]. Avisa el valor nuevo con alCambiar(n).
export function stepper(valor, min, max, alCambiar, etiqueta) {
  const numero = el('output', { ariaLive: 'polite' });
  const menos = el('button', { type: 'button', ariaLabel: `Restar ${etiqueta}` }, '−');
  const mas = el('button', { type: 'button', ariaLabel: `Sumar ${etiqueta}` }, '+');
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
