// Ayudas de pantalla que usan pedir.js y caja.js.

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
