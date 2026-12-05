---
name: dev/SET Pedidos
description: Pedidos por QR de mesa o por link, con caja y cocina en vivo, en estilo de kiosco de comida rápida.
colors:
  # Cliente (css/pedir.css) y pantallas del local (css/estilos.css): los mismos valores
  rojo: "#D7261E"
  rojo-oscuro: "#A8160F"
  rojo-claro: "#FDECEA"
  mostaza: "#FFB020"
  mostaza-claro: "#FFF1D2"
  tinta: "#1C1512"
  gris: "#625B55"
  linea: "#E4DFD9" # local; el cliente usa #E7E2DC
  fondo: "#F4F2EF" # local; el cliente usa #F5F3F0 en la columna de categorias
  blanco: "#FFFFFF"
  ok: "#12723A"
  ok-claro: "#DDF5E4"
  error: "#B42318"
  error-claro: "#FEF3F2"
typography:
  numero-ticket:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "6rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  numero-pedido:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 1
  titulo-local:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.1
  titulo-seccion:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
  titulo-chico:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
  nombre-producto:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
  precio:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 800
    fontFeature: "tnum"
  boton:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
  ficha:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 600
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  secundario:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  etiqueta:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
rounded:
  control: "12px"
  boton: "14px"
  opcion: "16px"
  barra: "18px"
  tarjeta: "20px"
  ticket: "28px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  margen: "20px"
components:
  boton-principal:
    backgroundColor: "{colors.rojo}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.boton}"
    height: "44px"
  boton-barra:
    backgroundColor: "{colors.rojo}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.barra}"
    height: "60px"
  etiqueta-precio:
    backgroundColor: "{colors.mostaza}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pill}"
  tarjeta-producto:
    backgroundColor: "{colors.blanco}"
    rounded: "{rounded.tarjeta}"
  ficha-categoria:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pill}"
    height: "48px"
  ficha-categoria-actual:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.blanco}"
  opcion-elegida:
    backgroundColor: "{colors.rojo-claro}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.opcion}"
  ticket:
    backgroundColor: "{colors.rojo}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.ticket}"
  columna-cabecera:
    textColor: "{colors.tinta}"
  columna-listos:
    backgroundColor: "{colors.ok}"
    textColor: "{colors.blanco}"
  barra-local:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.blanco}"
---

# Design System: dev/SET Pedidos

## Overview

**Creative North Star: "El kiosco de comida rápida"**

El cliente pide como en el kiosco de autoservicio de una cadena de comida rápida, pero en su celular: la comida en fotos grandes sobre tarjetas blancas, el precio en una etiqueta mostaza que se ve primero y botones rojos gruesos que se tocan sin pensar. La caja y la cocina son la pantalla de pedidos del mismo local: tres columnas con su color, el número de cada pedido enorme y un botón ancho para avanzar.

Un solo mundo para todo el sistema: **pedir.html** (`css/pedir.css`) y las pantallas del local (**caja, cocina, stock, menú, ventas y QR**, `css/estilos.css`) usan los mismos colores, la misma letra y las mismas formas. Cada hoja de estilos tiene sus valores en `:root` para que los estudiantes la lean sola.

Sin marca ajena: el estilo es de "comida rápida", no de una cadena. Nada de arcos, nombres, mascotas ni los colores exactos de otra marca. Nada de cuadrillé ni de bodegón.

**Key Characteristics:**
- Rojo ketchup para todo lo que se toca; mostaza solo para precios, contadores, "Por cobrar" y la página actual, siempre con texto tinta.
- Fondo gris neutro con tarjetas blancas; la calidez la ponen las fotos y el rojo.
- Títulos, precios, números y botones en Rubik (archivo propio en `fonts/`); el texto corrido en la fuente del celular.
- Esquinas redondeadas generosas (12 a 28px) y objetivos táctiles de 44px o más.
- Mobile first, con `@media (min-width: ...)` al final.


## Colors

Pocos colores y cada uno con un solo trabajo: rojo para lo que se toca, mostaza para la plata, verde para "listo", rojo error para lo que falla. Todo lo demás es tinta y grises cálidos. En el cliente el rojo además es la banda de arriba y el ticket; en las pantallas del local el color se achica a botones, puntos y etiquetas chicas.

### Primary
- **Rojo** (`rojo`): banda de arriba del cliente, botón principal (Agregar, Ver pedido, Confirmar pedido, Cobrado, Listo, Entregado, también el Listo de la cocina), la opción y la forma de pago elegidas, la cabecera del ticket, el foco de los campos y el punto de "En cocina". Siempre con texto blanco.
- **Rojo oscuro** (`rojo-oscuro`): botón apretado o con el mouse encima, títulos de "1 de 3" en la hoja y textos de aviso.
- **Rojo claro** (`rojo-claro`): fondo de la opción y la forma de pago elegidas, y de los avisos.

### Secondary
- **Mostaza** (`mostaza`): solo plata y "Por cobrar": monto del ticket, total a pagar, contador de la barra, "Seguir pidiendo" (pedido del local) y el punto de "Por cobrar". Siempre con texto tinta, nunca blanco.
- **Mostaza claro** (`mostaza-claro`): fondo del total a pagar, de la caja del alias y de la pastilla "Sin cobrar" en Ventas.

### Neutral
- **Tinta** (`tinta`): texto principal, ficha de categoría actual, etiqueta "obligatorio", barra de arriba del local, pastilla de origen ("Mesa 4" llena; "Retira" y "Envío" con contorno), pestaña elegida, total del día en Ventas y fichas marcadas en Usuarios.
- **Gris** (`gris`, cálido): descripciones, ayudas y metadatos (6:1 sobre el fondo).
- **Línea** (`linea`): bordes de botones, opciones y campos; divisores.
- **Fondo** (`fondo`): columna de categorías del cliente y fondo de las pantallas del local; bandas de 8px entre bloques del producto. El cliente tiene fondo blanco, como el kiosco.
- **Blanco** (`blanco`): tarjetas, hoja, barras fijas, campos.

### Estados
- **Verde** (`ok`, fondo `ok-claro`): solo "listo": punto de "Listos", etiqueta "completo", "¡Tu pedido está listo!", la marca "Entrega rápida" y el punto de "En vivo". Sin aros ni rellenos de tarjeta.
- **Error** (`error`, fondo `error-claro`): avisos de error, "Cancelar" y lo marcado sin stock en Stock.

### Named Rules
**La regla del rojo que se toca.** El rojo es para lo que se toca y lo elegido. Lo que solo se lee va en tinta o gris.

**La regla de la mostaza con tinta.** La mostaza nunca lleva texto blanco: marca plata y "Por cobrar". La única excepción como botón es "Seguir pidiendo", que pidió el local.

**La regla de un color por trabajo.** Antes de pintar algo, preguntar qué trabajo hace el color. Si no es tocar, plata, listo o error, va en tinta o gris. Las tarjetas son siempre blancas: el estado lo dicen el punto, la etiqueta o la columna, no el fondo.

**La regla del estado escrito.** El color de una columna o de un estado siempre va con su nombre escrito (Por cobrar, En cocina, Listos, Sin stock).

## Typography

**Display Font:** Rubik (variable, `fonts/rubik-latin.woff2`, 35 KB, `font-display: swap`)
**Body Font:** system-ui (-apple-system, Segoe UI, Roboto)

**Character:** Rubik es una sans de esquinas apenas redondeadas, gruesa y amable: la voz de un menú de comida rápida. Va en títulos, nombres de productos, precios, números de pedido y botones. Lo que se lee en párrafo (descripciones, ayudas, campos) queda en la fuente del celular, que carga al instante. Si Rubik tarda, se ve la del sistema y cambia sola.

### Hierarchy
- **Número del ticket** (800, 6rem, 1, −0.03em, cifras tabulares, blanco sobre rojo): el número que el cliente dice en caja.
- **Número de pedido en caja** (800, 2rem; 2.5rem en cocina): lo más pesado de cada tarjeta.
- **Nombre del local** (800, 1.75rem, 1.1): en la banda roja; "Tu pedido" usa el mismo tamaño.
- **Sección** (800, 1.375rem): categorías del menú y nombre del producto en la hoja (1.5rem).
- **Producto** (700, 1rem, 1.2): nombre en tarjetas, carrito y opciones.
- **Precio** (800, 1rem, tabulares): en la etiqueta mostaza.
- **Botón** (700, 1.125rem en las barras; 600 en los comunes).
- **Body** (400, 16px, 1.45) y **secundario** (400, 0.875rem, gris).
- **Etiqueta** (700, 0.75rem): "obligatorio", "completo", "Sin stock".

### Named Rules
**La regla del número primero.** En cualquier pantalla donde aparezca un pedido, su número es el texto más grande de ese bloque.

**La regla de una sola letra propia.** Solo Rubik se agrega, desde la carpeta `fonts/`. Nada de fuentes de Google ni de otra fuente para pedir y la caja.

## Layout

### Cliente (pedir.html): el kiosco
- **Siempre, como en las pantallas de las sucursales:** columna de categorías a la izquierda (100px en el celular, 200px desde 700px, 240px desde 1100px), pegada arriba y con su propio scroll, sobre fondo gris; la categoría que se ve queda blanca, con texto rojo y sombra. A la derecha, "Recomendados" y los productos.
- **Celular:** banda roja con el nombre; mosaicos de a 2; el producto se abre a pantalla completa (foto de 38dvh); barra fija abajo con "Ver pedido", contador mostaza y total en negrita.
- **Desde 700px:** mosaicos de a 3 (de a 4 desde 1100px) con la descripción en dos líneas; el producto se abre como diálogo centrado de min(38rem, 94vw).
- **Carrito y ticket:** columna de 40rem. Cada línea del carrito: foto de 64px, nombre y detalle, precio arriba a la derecha y la cantidad abajo a la derecha junto a "Editar".
- Margen lateral constante de 1.25rem; separación entre tarjetas de 0.75rem (1rem desde 700px).

### Local (caja, cocina, stock, menú, ventas, QR)
- **Celular:** barra tinta arriba con la navegación en una fila que se desliza; en la caja, pestañas en tres partes iguales y una columna por vez.
- **Desde 900px:** las tres columnas juntas con su cabecera de color; la navegación sube a la barra.
- **Cocina:** grilla `auto-fill` de tarjetas de al menos 18rem.
- Paneles en 84rem; login en 24rem.

## Elevation & Depth

Tarjetas blancas sobre fondo gris con una sombra corta y suave; lo que flota (barras fijas, la X de la hoja) lleva una sombra más marcada hacia arriba.

### Shadow Vocabulary
- **Tarjeta** (`0 1px 2px rgb(28 21 18 / .06), 0 6px 16px rgb(28 21 18 / .07)`): productos, destacados, carrito, formas de pago, ticket. En el local: `0 1px 2px … / .06, 0 4px 12px … / .06`.
- **Tarjeta con el mouse encima** (`0 2px 4px … / .08, 0 12px 28px … / .12`): productos en la compu; la foto crece 3% dentro de su marco.
- **Lo que flota** (`0 -6px 24px rgb(28 21 18 / .12)`): barra "Ver pedido", "Confirmar pedido" y pie de la hoja.
- **Velo** (`rgb(28 21 18 / .6)`): detrás de la hoja.

## Motion

Movimiento solo para dar respuesta o explicar un cambio, nunca de adorno. Dos curvas en `:root`: `--salida` (`cubic-bezier(.23, 1, .32, 1)`, sale rápido y frena suave) y `--cajon` (`cubic-bezier(.32, .72, 0, 1)`, la de los cajones de iPhone). Nada usa `ease-in`.

- **Toque:** todo botón se achica a 97% en 160ms; las tarjetas grandes a 98%; opciones y formas de pago a 99%.
- **Mouse (solo con `hover: hover` y `pointer: fine`):** la tarjeta de producto sube 2px y su foto crece 3% dentro del marco; el botón rojo pasa a rojo oscuro.
- **Hoja de opciones:** sube en 400ms con `--cajon` y baja en 250ms (salir es más rápido que entrar). En la compu es un diálogo centrado que aparece creciendo de 96% a 100% en 300ms. Usa transiciones con `@starting-style`, así se puede interrumpir; en navegadores viejos aparece sin animar.
- **Barra "Ver pedido":** entra desde abajo en 400ms; el contador mostaza da un salto (130%) cada vez que se agrega algo.
- **Ticket:** entra una sola vez (500ms) y el número llega 120ms después.
- **Caja:** un pedido que acaba de entrar aparece desde arriba y queda con un borde tinta unos 4 segundos, para verlo de reojo.
- **Menos movimiento (`prefers-reduced-motion`):** se van los desplazamientos y achiques; quedan los cambios de color y los fundidos.

## Shapes

Redondeado y gordito, como una bandeja de comida rápida. Tarjetas de producto 20px, ticket 28px, hoja 28px arriba (todas las esquinas como diálogo), barras 18px, opciones y formas de pago 16–18px, botones 14px (12px en el local), campos 12–14px. Círculos de 40–44px para el "+", la cantidad y la X. Pastillas para precios, fichas de categoría, contador y etiquetas.

## Components

### Cliente
- **Mosaico de producto:** todo el mosaico es un botón con borde fino: foto cuadrada (sin foto: el dibujo de su categoría en rojo sobre gris cálido, `js/dibujos.js`), nombre centrado en 700 y precio en 800 tinta debajo. Sin stock: fondo gris, foto en gris y pastilla tinta "Sin stock".
- **Producto abierto:** nombre en 1.75rem 800 centrado, descripción y el precio en 1.5rem 800; presentación y sabor en fichas de a dos con el precio en negrita; pie con la cantidad y "Agregar · $total" de 60px.
- **Seguir pidiendo:** botón mostaza lleno de 52px con texto tinta en 800 y la flecha, arriba del pedido.
- **Total a pagar:** caja mostaza claro con borde mostaza de 2px, "Total a pagar" a la izquierda y el monto en 2rem 800. El botón "Confirmar pedido" lleva el total en negrita a la derecha.
- **Monto en el ticket:** el monto a pagar va en negrita sobre mostaza dentro de las instrucciones. Cuando el pedido se cobra, las instrucciones de pago desaparecen; al entregarse, vuelve solo al menú.
- **Ficha de categoría:** pastilla blanca de 48px con la foto del primer producto de la categoría; la actual en tinta con texto blanco.
- **Hoja de opciones:** sube desde abajo; foto de 220px, nombre en 800, bloques separados por 8px de fondo, opciones como fichas de 56px con borde de 2px (la elegida en rojo con fondo rojo claro), pie pegado abajo con la cantidad y "Agregar · $total". Si falta elegir algo, el botón dice qué falta en rojo oscuro sobre fondo gris.
- **Forma de pago:** tarjeta blanca con radio; la elegida con borde rojo y fondo rojo claro.
- **Ticket:** tarjeta con cabecera roja ("Tu número de pedido es" y el número en 6rem blanco) y cuerpo blanco con las instrucciones, el alias y el estado del pedido.
- **Créditos de fotos:** una línea chica al final del menú mientras se usen las fotos de demo (la del lomito es CC BY 3.0 y pide nombrar al autor). Se borra cuando el local sube sus fotos.
- **Dibujos de categoría** (`js/dibujos.js`): hamburguesa, sándwich, papas, plato, pizza, empanada, postre, bebida y promo, en trazo de 2.5 sobre 48×48, en rojo. Se eligen por una palabra del nombre de la categoría; lo que no coincide usa el plato. También van en las fichas de categoría sin foto.
- **Iconos:** trazos SVG propios (`icono()` en js/dom.js), sin librerías.
- **Avisos en el ticket:** botón blanco de 52px con borde tinta y campana, "Avisarme cuando esté listo"; una vez aceptado queda una línea gris que lo confirma. Si el navegador no tiene avisos o los bloqueó, no se muestra nada.

### Local
- **Barra de arriba:** tinta; "Caja" en 800; "En vivo" con un punto verde; navegación en pastillas, la actual en blanco con texto tinta. Solo aparecen las páginas del usuario.
- **Cabecera de columna:** nombre y cantidad en tinta 800 con un punto de 10px de su color (mostaza Por cobrar, rojo En cocina, verde Listos) y una línea abajo.
- **Tarjeta de pedido:** N° en 2rem a la izquierda, pastilla de origen a la derecha (llena en tinta "Mesa 4"; con contorno tinta "Retira" o "Envío"), marca verde "Entrega rápida" (todo lo llevan los mozos) o "Los mozos llevan ya: …" (pedido con comida y bebida o postre), total en Rubik 800 con método y minutos, cliente y dirección si los hay, cada item con la cantidad en un cuadradito, y los botones de 52px (el principal rojo y ancho, "Cancelar" con texto rojo).
- **Botones:** principal rojo con texto blanco (también en la cocina); por defecto blanco con borde de 2px; peligro con texto rojo error.
- **Entrega rápida (caja):** un pedido de solo bebidas o postres tiene el botón "Cobrado y entregado": al tocarlo sale del tablero y queda en Ventas.
- **Para los mozos (caja, solo pedidos de mesa):** en un pedido cobrado que tiene comida y bebidas o postres, esas cosas salen en una tarjeta aparte arriba de "Listos", con la etiqueta verde "Para los mozos" y el botón **Ya lo llevaron**; la tarjeta original dice en gris que ya está en Listos.
- **Stock, categorías plegables:** cada categoría es una barra blanca con sombra de 60px, el nombre en 800 tinta, la cantidad de productos en gris y una pastilla roja clara "N con faltantes"; una flecha a la derecha gira al abrir. Arriba, buscador de 52px con borde tinta (rojo al escribir). Las fichas de opción van sobre gris cálido con texto tinta en 600; la que coincide con la búsqueda pasa a blanco con borde tinta.
- **Lo que eligió el cliente (caja y cocina):** un renglón por cosa en tinta; etiqueta chica en mayúsculas (SIN roja; CON, SABOR y SALSAS tinta) y el texto de SIN en rojo y negrita: es lo único que no puede fallar. En promos de varias hamburguesas, "Hamburguesa 1" en 800 delante.
- **Usuarios:** tarjetas por cuenta con su email y las páginas como fichas; la marcada en tinta con texto blanco. Perfiles rápidos (Caja, Cocina, Encargado) como botones.
- **Stock > En todos los productos:** tarjeta blanca con las opciones repetidas como fichas ("Doble en 9"), que marcan sin stock en todos los productos a la vez.
- **Pestañas de la caja (celular):** cada una con el punto de su columna; la elegida en tinta.
- **Ventas:** el estado de cada pedido en una pastilla gris con su nombre; solo "Sin cobrar" (mostaza claro) y los anulados (rojo claro) tienen color. El total del día va en una tarjeta tinta. Filas alternadas, el último pedido arriba.
- **Stock:** un producto entero sin stock pone su tarjeta en rojo claro.
- **Editor de menú (arma la página principal):** arriba "Agregar producto" y una ayuda corta; después **Recomendados** (tarjetitas con foto que se ordenan arrastrando y se sacan con la cruz). Cada categoría tiene una cabecera con asa de seis puntos, nombre en 800, cantidad en gris y las pastillas **Mesa** / **Online** para toda la categoría, con una línea abajo. Los productos van en 2 columnas (1 en el celular): tarjeta blanca con asa, foto de 64px, nombre y precio que parecen texto y se vuelven campo al tocarlos (borde rojo al escribir), Mesa/Online (prendida en tinta; apagada en contorno gris tachado), estrella de Recomendados (mostaza claro con borde mostaza cuando está) y "Editar", que abre el editor completo en un diálogo centrado. Lo que no se vende va sobre gris. Arrastrar: la tarjeta queda al 55% con sombra mientras se lleva; con el teclado, flechas sobre el asa.
- **Calendario de Ventas:** tarjeta blanca con el mes, flechas y siete columnas desde el lunes; días de 44px. El elegido en rojo, hoy con borde tinta, los futuros apagados y los días con ventas cobradas con un punto mostaza abajo del número (blanco sobre el elegido). En la compu va a la izquierda del resumen del día.
- **Avisar por WhatsApp (caja):** en pedidos por link cobrados o listos, botón ancho de 48px blanco con borde tinta y globito ("Avisar que está listo"); ya mandado, borde claro y texto gris "Avisado por WhatsApp · reenviar".

## Do's and Don'ts

### Do:
- **Do** usar solo los colores de `:root` de cada hoja (`--rojo`, `--mostaza`, `--tinta`, …).
- **Do** dejar el rojo para lo que se toca y lo elegido, siempre con texto blanco.
- **Do** poner la mostaza con texto tinta, en precios, contadores y "Por cobrar".
- **Do** mostrar cada producto con foto (todos tienen una, de muestra hasta que el local suba las suyas); sin foto, el dibujo de su categoría.
- **Do** poner arriba de su columna los pedidos de entrega rápida.
- **Do** escribir títulos, precios, números y botones en Rubik; el texto corrido en la fuente del sistema.
- **Do** mantener todo lo tocable en 44px o más.
- **Do** respetar `env(safe-area-inset-*)` y apagar animaciones con `prefers-reduced-motion`.
- **Do** dejar los campos en 16px para que iPhone no haga zoom.

### Don't:
- **Don't** usar logos, nombres, mascotas ni los colores exactos de otra cadena de comida rápida.
- **Don't** volver al cuadrillé, al bodegón ni a cosas regionales en pedir o la caja.
- **Don't** poner texto blanco sobre mostaza ni usar la mostaza como botón.
- **Don't** usar el color como única señal de estado.
- **Don't** marcar un estado con una raya de un solo lado de la tarjeta: el estado lo dicen la columna y su cabecera.
- **Don't** mostrar en pedir.html la mesa del cliente: el cliente anónimo no puede leer su nombre por las reglas RLS.
- **Don't** sumar fuentes de internet, librerías de iconos ni frameworks de CSS.
- **Don't** escribir colores sueltos fuera de `:root` cuando ya existe un token que sirve.
