---
version: 1
slug: "pedir-html"
primary_target: "pedir.html"
related_targets: []
---

# pedir.html (página del cliente)

Modo: Operate. El cliente arma su pedido desde la mesa con el celular, a una mano y muchas veces con poca señal, y lo paga en caja con su número.

Alcance: solo pedir.html. Caja, ventas y QR siguen con css/estilos.css. Se pidió: más vistoso, con fotos, "premium, como de marca grande", que no parezca app de delivery, botones obvios, carga liviana, CSS legible para estudiantes de primer año.

Contenido: menú de Supabase. Fotos de demo de Unsplash en img/demo/ (para reemplazar por fotos del local); productos sin foto tienen que verse completos igual.

## Direction contract

THESIS: Un bodegón de barrio hecho con oficio de marca grande: la comida en foto manda, el rojo tomate marca lo que se toca y el cuadrillé del mantel aparece solo como cinta fina. Rechaza la carta de delivery (buscador, tarjetas grises iguales, rojo chillón por todos lados).

OWN-WORLD: Blanco puro, tinta marrón casi negra, rojo tomate (#C8231B) para acciones y rojo oscuro para precios destacados; cinta de cuadrillé tomate de 10px; fotos con esquinas de 18–22px; títulos en 900 con interletra apretada, todo en la fuente del sistema.

STORY: El cliente ve el nombre del local, recorre los destacados con foto, toca un producto, elige opciones en la hoja que sube, ve su pedido, elige cómo paga y recibe un número grande para decir en caja.

FIRST VIEWPORT: Cinta de cuadrillé arriba; nombre del local en 28px/900 a la izquierda (sin pastilla "Mesa N": el cliente anónimo no puede leer el nombre de la mesa por las reglas RLS de la base); carrusel horizontal de los destacados que elige el local (config > destacados) en tarjetas con foto de 300×190 y etiqueta blanca con nombre y precio; pestañas de categoría subrayadas en tomate, pegadas arriba al bajar; lista con nombre, descripción, precio y foto de 104px a la derecha con un "+" tomate encima; barra fija abajo con botón tomate de 60px "Ver pedido · N · $total".

FORM: El mantel de bodegón, versión premium con fotos (B. Bodegón tomate), elegido por el usuario en la ronda segura; lista propia, posición 2 de 3. seed:4358379ea93aba73

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
