---
version: 1
slug: "caja-html"
primary_target: "caja.html"
related_targets: ["cocina.html","stock.html","menu.html","ventas.html","qr.html"]
---

# caja.html y pantallas del local (cocina, stock, menú, ventas, QR)

Modo: Operate. La cajera mira de reojo entre cliente y cliente; la cocina lee de lejos.

Alcance: css/estilos.css (compartido por caja, cocina, stock, menú, ventas y QR) y el armado de la tarjeta de pedido en js/caja.js. Mismo mundo que pedir.html, en versión de mostrador.

## Direction contract

THESIS: La pantalla de pedidos de un local de comida rápida: tres columnas con su color de estado y el número de cada pedido enorme. Rechaza el panel gris de administración.

OWN-WORLD: Barra de arriba tinta #1C1512 con el punto "En vivo"; fondo gris cálido #F3EFEA; tarjetas blancas de 16px; cabeceras de columna llenas: mostaza Por cobrar, rojo En cocina, verde Listos; botón principal rojo con texto blanco; números y totales en Rubik 800.

STORY: La cajera ve cuántos pedidos hay por columna, lee el número y el total sin acercarse, toca Cobrado, Listo o Entregado con un botón grande.

FIRST VIEWPORT: Barra tinta con "Caja", estado de conexión y navegación; tres columnas con cabecera de color y contador; tarjetas con N° en 2rem, mesa o cliente a la derecha, tiempo en una pastilla, items con cantidad en cuadradito, total y botón ancho.

FORM: Pantalla de pedidos de comida rápida, en el mismo mundo que pedir.html. seed: none (pinned) "y la de la caja también, que se vea muy bien y que sea fácil de usar"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
