# Prueba A/B de la página del cliente (pedir.html)

**A:** el diseño anterior (fichas de categoría arriba, tarjetas con foto y "+", hoja que sube hasta la mitad, total en una fila).
**B:** estilo kiosco de comida rápida (categorías en una columna a la izquierda, mosaicos con foto y precio en negrita, producto a pantalla completa, total a pagar en caja mostaza, monto resaltado en el ticket).

Cómo se midió: las dos versiones con la misma carta (los 56 productos de Las Talitas) y el mismo guion automático en el navegador:
ver el menú → tocar una categoría → abrir "Sándwich de lomo" → agregar → ver el pedido → confirmar → ver el número.
Es una prueba de diseño hecha en la compu, no con clientes reales: mide qué entra en la pantalla y qué tan grande y marcado se ve lo importante.

## Celular (390 × 844)

| Qué se midió | A | B | Mejor |
|---|---|---|---|
| Categorías que se ven sin deslizar | 2 de 9 | 7 de 9 | B |
| Productos en pantalla al elegir una categoría | 4 | 6 | B |
| Largo de la página con toda la carta | 9.565 px | 7.295 px (−24 %) | B |
| Precio en el menú | 16 px, negrita | 16,8 px, negrita | B (apenas) |
| Botón más chico de la pantalla | 50 px | 75 px | B |
| Opciones del producto que se ven al abrirlo | 4 | 4 | Igual |
| Primera opción del producto (más arriba es mejor) | 481 px | 544 px | A |
| Botón "Agregar" | 72 px | 74 px | Igual |
| Total a pagar | 22 px, sin fondo | 32 px, en caja mostaza | B |
| Total dentro del botón "Confirmar pedido" | Sí | Sí, en negrita aparte | B |
| Número de pedido | 96 px | 104 px | B |
| Monto a pagar en el ticket | Negrita | Negrita sobre mostaza | B |

## Compu (1280 × 800)

| Qué se midió | A | B | Mejor |
|---|---|---|---|
| Productos en la primera pantalla | 0 | 4 | B |
| Categorías que se ven | 9 de 9 | 9 de 9 | Igual |
| Productos en pantalla al elegir una categoría | 3 | 8 | B |
| Largo de la página | 8.302 px | 6.642 px (−20 %) | B |
| Precio en el menú | 16 px | 18,4 px | B |
| Opciones del producto que se ven al abrirlo | 4 | 5 | B |
| Total a pagar | 22 px, sin fondo | 32 px, en caja mostaza | B |

## Resultado

Gana **B** en 15 de 19 mediciones, empata en 3 y pierde en 1: en el celular, la foto del producto a pantalla completa
baja la primera opción 63 px. Se aceptó porque se siguen viendo las mismas 4 opciones y la foto grande es lo que
pidió el local ("al estilo de los kioscos"). Quedó B.

**No se comparó:** el alto de las formas de pago y el precio dentro del producto, porque la versión A se midió con el HTML nuevo
(los íconos de pago y el precio del producto se agregaron para B y en A aparecían sin estilo).

## Para una prueba con clientes reales

Esta prueba mide el diseño, no lo que hacen los clientes. Para eso habría que mostrar A a la mitad de los clientes y B a la
otra mitad durante unas semanas y contar cuántos confirman el pedido y cuánto tardan. Necesita una tabla nueva en Supabase
para guardar esos datos; no está hecho.
