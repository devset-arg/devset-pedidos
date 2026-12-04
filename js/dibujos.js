// Dibujos por categoria para los productos sin foto (como en las pantallas de los kioscos).
// Son trazos fijos nuestros (nunca datos del usuario), por eso aca si se puede usar innerHTML.
// Se elige por una palabra del nombre de la categoria: "Hamburguesas" -> hamburguesa.

const TRAZOS = {
  hamburguesa: '<path d="M9 21a15 11 0 0 1 30 0z"/><path d="M7 26c3-2.5 5 2.5 8.5 0s5 2.5 8.5 0 5 2.5 8.5 0 5 2.5 8.5 0"/>'
    + '<rect x="8" y="29" width="32" height="5" rx="2.5"/><path d="M9 37h30v1a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z"/>'
    + '<path d="M18 15h.01M24 13h.01M30 15h.01"/>',
  sandwich: '<path d="M4 23c0-3 3-6 8-6h24c5 0 8 3 8 6z"/><path d="M15 17l-3 6M24 17l-3 6M33 17l-3 6"/>'
    + '<path d="M4 27c3 2 5-2 8 0s5-2 8 0 5-2 8 0 5-2 8 0 5-2 8 0"/><path d="M4 31h40c0 3-3 6-8 6H12c-5 0-8-3-8-6z"/>',
  papas: '<path d="M15 21l-2-13M20 21l-1-15M25 21l1-14M30 21l2-12M34 21l2-9"/><path d="M11 21h26l-3 21H14z"/>'
    + '<path d="M18 31a6 4 0 0 0 12 0"/>',
  plato: '<circle cx="27" cy="26" r="15"/><circle cx="27" cy="26" r="9"/><path d="M6 8v9a3 3 0 0 0 6 0V8M9 8v34"/>',
  pizza: '<path d="M24 6 8 40c10 4 22 4 32 0z"/><path d="M11 33c8 3 18 3 26 0"/>'
    + '<circle cx="23" cy="21" r="2"/><circle cx="28" cy="29" r="2"/><circle cx="19" cy="30" r="2"/>',
  empanada: '<path d="M6 32a18 17 0 0 1 36 0z"/><path d="M7 32c2 3 4-2 6 1s4-2 6 1 4-2 6 1 4-2 6 1 4-2 6 1 3-2 4-1"/>'
    + '<path d="M17 22h.01M24 19h.01M31 22h.01"/>',
  postre: '<path d="M8 40V24L38 14v26z"/><path d="M8 31l30-8"/><path d="M8 24c3 3 6-3 9 0s6-3 9 0 6-3 9 0"/>'
    + '<circle cx="31" cy="9" r="3"/>',
  bebida: '<path d="M13 17h22l-3 25H16z"/><path d="M11 17h26"/><path d="M26 17l4-11h6"/><path d="M15 27h18"/>',
  promo: '<path d="M7 24V8h16l18 18-15 15z"/><circle cx="15" cy="16" r="3"/><path d="M21 30l8-8M22 23h.01M28 29h.01"/>',
};

// Palabra de la categoria -> dibujo. Lo que no coincide usa el plato.
const PALABRAS = [
  ['hambur', 'hamburguesa'], ['burg', 'hamburguesa'], ['sándwich', 'sandwich'], ['sandwich', 'sandwich'],
  ['lomo', 'sandwich'], ['papa', 'papas'], ['pizza', 'pizza'], ['empanada', 'empanada'],
  ['postre', 'postre'], ['bebida', 'bebida'], ['gaseosa', 'bebida'], ['promo', 'promo'],
];

export function dibujo(categoria) {
  const texto = categoria.toLowerCase();
  const nombre = PALABRAS.find(([palabra]) => texto.includes(palabra))?.[1] ?? 'plato';
  const span = document.createElement('span');
  span.className = 'dibujo';
  span.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
  return span;
}
