// Como armo el dueno la carta (menu.html): orden de categorias, orden de productos y donde se vende.
// Sin nada de pantalla: asi se prueba con node --test y lo usan la pagina del cliente y el menu.

// config.orden_categorias: ["Promos","Hamburguesas"]. Vacio o roto: sin orden elegido.
export function leerOrdenCategorias(valor) {
  try {
    const lista = JSON.parse(valor || '[]');
    return Array.isArray(lista) ? lista.filter((c) => typeof c === 'string') : [];
  } catch {
    return [];
  }
}

// Las categorias en el orden del dueno; las que no eligio (nuevas) van al final, en el orden
// de siempre: la del producto cargado primero (id mas chico) va antes.
export function categoriasEnOrden(productos, ordenCategorias = []) {
  const porId = [...productos].sort((a, b) => a.id - b.id);
  const todas = [...new Set(porId.map((p) => p.categoria))];
  const elegidas = ordenCategorias.filter((c) => todas.includes(c));
  return [...elegidas, ...todas.filter((c) => !elegidas.includes(c))];
}

// Todos los productos ordenados: por categoria (orden del dueno), despues por "orden" y,
// si empatan (todavia no se ordeno), como siempre: por id.
export function ordenarCarta(productos, ordenCategorias = []) {
  const posicion = new Map(categoriasEnOrden(productos, ordenCategorias).map((c, i) => [c, i]));
  return [...productos].sort((a, b) => posicion.get(a.categoria) - posicion.get(b.categoria)
    || (a.orden ?? 0) - (b.orden ?? 0) || a.id - b.id);
}

// Lo que se vende por este canal: en las mesas (QR) o en el pedido online (link de retiro o envio).
// Sin la migracion 14 los productos no traen en_mesa / en_link: se venden en los dos.
export const seVendeEn = (p, paraLlevar) => (paraLlevar ? p.en_link : p.en_mesa) !== false;

// Mueve un elemento de una lista a otra posicion (arrastrar en menu.html).
export function mover(lista, desde, hasta) {
  const copia = [...lista];
  const [item] = copia.splice(desde, 1);
  copia.splice(hasta, 0, item);
  return copia;
}

// config.destacados: "3,4,5" -> [3,4,5] (sin vacios ni repetidos).
export const leerDestacados = (valor) => [...new Set(String(valor ?? '').split(',').map(Number).filter((n) => n > 0))];
