// Pasa las opciones de un producto de texto (lo que escribe el dueno en el editor) a datos y al reves.
// Sin nada de pantalla: asi se puede probar con node --test.

// Un renglon por opcion; los renglones vacios no cuentan.
export function renglones(texto) {
  return texto.split('\n').map((r) => r.trim()).filter(Boolean);
}

// "Queso: 800" -> { nombre: 'Queso', precio: 800 }
export function extrasDeTexto(texto) {
  return renglones(texto).map((r) => {
    const m = r.match(/^(.+?)\s*:\s*(\d+)$/);
    if (!m) throw new Error(`Extra mal escrito: "${r}". Escribilo así: Queso: 800`);
    return { nombre: m[1], precio: Number(m[2]) };
  });
}

export const extrasATexto = (extras) => extras.map((e) => `${e.nombre}: ${e.precio}`).join('\n');

// "Docena (12): 12000" -> { nombre: 'Docena', unidades: 12, precio: 12000 }
export function presentacionesDeTexto(texto) {
  return renglones(texto).map((r) => {
    const m = r.match(/^(.+?)\s*\((\d+)\)\s*:\s*(\d+)$/);
    if (!m || Number(m[2]) < 1) throw new Error(`Presentación mal escrita: "${r}". Escribila así: Docena (12): 12000`);
    return { nombre: m[1], unidades: Number(m[2]), precio: Number(m[3]) };
  });
}

export const presentacionesATexto = (lista) =>
  lista.map((p) => `${p.nombre} (${p.unidades}): ${p.precio}`).join('\n');
