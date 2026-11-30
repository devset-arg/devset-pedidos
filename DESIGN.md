---
name: dev/SET Pedidos
description: Pedidos por QR de mesa para un local de comida, con caja en vivo.
colors:
  # Pantallas del local (caja, ventas, QR) — css/estilos.css
  carbon: "#1F2328"
  gris-texto: "#5B6270"
  amarillo-yema: "#FFC400"
  gris-mostrador: "#F4F5F7"
  borde: "#E2E4E8"
  blanco: "#FFFFFF"
  gris-sobre-carbon: "#C9CDD4"
  crema-aviso: "#FFF6D6"
  crema-aviso-borde: "#F5D76E"
  rojo-error: "#B42318"
  rojo-error-fondo: "#FEF3F2"
  rojo-error-borde: "#FDA29B"
  verde-ok: "#067647"
  verde-ok-fondo: "#DCFAE6"
  # Página del cliente (pedir.html) — css/pedir.css
  tomate: "#C8231B"
  tomate-oscuro: "#9C160F"
  tomate-claro: "#FCEDEB"
  tinta-bodegon: "#211714"
  gris-bodegon: "#6F6460"
  linea-bodegon: "#EEE8E5"
  fondo-suave-bodegon: "#F8F5F3"
  verde-bodegon: "#17703C"
  verde-bodegon-fondo: "#E3F4E9"
typography:
  # Pantallas del local
  cifra:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
  headline:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.3rem"
    fontWeight: 700
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 700
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  body-strong:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 650
  secundario:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
  # Página del cliente
  bodegon-numero:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "5.5rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.04em"
  bodegon-local:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  bodegon-seccion:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 900
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  bodegon-producto:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 800
    lineHeight: 1.25
  bodegon-precio:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 900
    fontFeature: "tnum"
  bodegon-body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  bodegon-secundario:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  bodegon-etiqueta:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "14px"
  pill: "999px"
  bodegon-control: "14px"
  bodegon-agregar: "16px"
  bodegon-foto: "18px"
  bodegon-destacado: "22px"
  bodegon-hoja: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  bodegon-margen: "20px"
  bodegon-gap: "12px"
components:
  # Pantallas del local
  button-principal:
    backgroundColor: "{colors.amarillo-yema}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.md}"
    padding: "0.6rem 1rem"
    height: "44px"
  button-default:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.md}"
    padding: "0.6rem 1rem"
    height: "44px"
  button-oscuro:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.md}"
    padding: "0.6rem 1rem"
    height: "44px"
  tarjeta:
    backgroundColor: "{colors.blanco}"
    rounded: "{rounded.lg}"
    padding: "1rem"
  input:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.md}"
    padding: "0.6rem 0.8rem"
    height: "44px"
  encabezado:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.blanco}"
    padding: "0.75rem 1rem"
  # Página del cliente
  bodegon-button-principal:
    backgroundColor: "{colors.tomate}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.bodegon-control}"
    padding: "0.6rem 1rem"
    height: "44px"
  bodegon-button-principal-active:
    backgroundColor: "{colors.tomate-oscuro}"
    textColor: "{colors.blanco}"
  bodegon-button-default:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.tinta-bodegon}"
    rounded: "{rounded.bodegon-control}"
    padding: "0.6rem 1rem"
    height: "44px"
  bodegon-button-barra:
    backgroundColor: "{colors.tomate}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.bodegon-foto}"
    padding: "0 1.25rem"
    height: "60px"
  bodegon-button-agregar:
    backgroundColor: "{colors.tomate}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.bodegon-agregar}"
    height: "56px"
  bodegon-button-agregar-falta:
    backgroundColor: "{colors.fondo-suave-bodegon}"
    textColor: "{colors.tomate-oscuro}"
  bodegon-mas:
    backgroundColor: "{colors.tomate}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.pill}"
    size: "40px"
  bodegon-pestana:
    textColor: "{colors.gris-bodegon}"
    typography: "{typography.bodegon-body}"
    height: "44px"
  bodegon-pestana-activa:
    textColor: "{colors.tinta-bodegon}"
  bodegon-producto:
    textColor: "{colors.tinta-bodegon}"
    padding: "1rem 0"
    height: "104px"
  bodegon-destacado:
    backgroundColor: "{colors.fondo-suave-bodegon}"
    rounded: "{rounded.bodegon-destacado}"
    width: "300px"
    height: "190px"
  bodegon-hoja:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.tinta-bodegon}"
    rounded: "{rounded.bodegon-hoja}"
  bodegon-pago:
    backgroundColor: "{colors.blanco}"
    rounded: "{rounded.bodegon-foto}"
    padding: "1rem"
  bodegon-pago-elegido:
    backgroundColor: "{colors.tomate-claro}"
  bodegon-ticket:
    backgroundColor: "{colors.blanco}"
    rounded: "{rounded.bodegon-hoja}"
    padding: "1.75rem 1.25rem 1.5rem"
---

# Design System: dev/SET Pedidos

## Overview

**Creative North Star: "La comanda" (local) y "Bodegón tomate" (cliente)**

Hoy conviven dos sistemas, cada uno con su hoja de estilos y su pantalla. El usuario pidió rediseñar solo la página del cliente por ahora, así que **pedir.html** estrena el sistema "Bodegón tomate" (`css/pedir.css`, autosuficiente) mientras **caja.html, ventas.html y qr.html** siguen con "La comanda" (`css/estilos.css`). No se mezclan: un token del bodegón no entra en la caja y viceversa. Si algún día se rediseñan las pantallas del local, se decide de nuevo; mientras tanto, cada alcance manda en lo suyo.

**Bodegón tomate (pedir.html).** Un bodegón de barrio hecho con oficio de marca grande. La comida en foto manda: la primera vista es un carrusel de destacados con fotos grandes y, abajo, una lista con foto de cada plato a la derecha. El fondo es blanco puro, el texto una tinta marrón casi negra, y un solo rojo tomate marca todo lo que se toca. El cuadrillé del mantel aparece solo como una cinta fina arriba y en la cabecera del ticket, nunca como fondo. Los títulos van en peso 900 con interletra apretada, siempre en la fuente del sistema, para que la página cargue al instante con poca señal. Se rechaza la carta de delivery: nada de buscador, tarjetas grises todas iguales ni rojo chillón por todos lados.

**La comanda (caja, ventas, QR).** Se lee como el papelito del pedido que pasa del mostrador a la cocina: un número grande, líneas claras, lo esencial a la vista. Base neutra y fría (carbón, grises y blanco), una franja carbón arriba que dice dónde estás, y un único amarillo yema que marca la acción. Más compacto que el cliente, porque la cajera necesita ver muchos pedidos a la vez sin perder el número de cada uno.

**Key Characteristics:**
- Dos alcances separados: Bodegón tomate en pedir.html, La comanda en caja, ventas y QR.
- Bodegón: blanco puro, tinta marrón, un solo rojo tomate para lo que se toca; precios destacados en tomate oscuro.
- Bodegón: cinta de cuadrillé tomate de 10px arriba, como único adorno.
- Bodegón: la foto manda; esquinas de 18 a 24px en fotos, hojas y tickets.
- Comanda: franja carbón pegada arriba y amarillo yema solo en la acción principal.
- Ambos: tipografía del sistema, objetivos táctiles de 44px o más, mobile first con `@media (min-width: ...)` al final.

## Colors

### Página del cliente: Bodegón tomate

Un blanco limpio con tinta cálida y un rojo de salsa que se reserva para lo que se toca.

#### Primary
- **Rojo tomate** (`tomate`): botón principal (Ver pedido, Agregar, Confirmar pedido), el círculo "+" de cada producto, el subrayado de la pestaña de categoría actual, el borde de la forma de pago elegida, `accent-color` de radios y checks, el cursor de texto, la `theme-color` del navegador, el fondo de la cinta de cuadrillé y el número del ticket. Siempre con texto blanco encima.
- **Tomate oscuro** (`tomate-oscuro`): precios de los destacados, títulos de bloque dentro de la hoja de opciones, el botón principal apretado, el texto del botón "Agregar" cuando falta elegir algo, el texto de los avisos y el contorno de foco.
- **Tomate claro** (`tomate-claro`): fondo de lo elegido (forma de pago marcada), de la selección de texto y de los avisos.

#### Neutral
- **Tinta de bodegón** (`tinta-bodegon`): texto principal, pestaña actual, etiqueta "obligatorio" y botón oscuro.
- **Gris de bodegón** (`gris-bodegon`): descripciones, pestañas no elegidas, ayudas, precios extra de cada opción, "Seguir pidiendo".
- **Línea** (`linea-bodegon`): divisores entre productos, entre opciones y bajo las pestañas; borde de botones por defecto y de las formas de pago.
- **Fondo suave** (`fondo-suave-bodegon`): fondo mientras carga una foto, producto apretado, separadores gruesos de 8px entre bloques de la hoja, interruptores, caja del alias y botón "Agregar" que espera una elección.
- **Blanco** (`blanco`): el fondo de toda la página, de la hoja, de las barras fijas y de la etiqueta sobre las fotos destacadas.

#### Estados
- **Verde de bodegón** (`verde-bodegon`, fondo `verde-bodegon-fondo`): solo la etiqueta "completo" de un grupo de opciones.

#### Named Rules
**La regla del tomate que se toca.** El rojo tomate es para lo que se toca y lo que el cliente eligió. Lo que solo se lee (nombres, descripciones, títulos) va en tinta o gris; el tomate oscuro queda para precios destacados y textos de estado.

**La regla del blanco puro.** El fondo de la página es blanco (#FFFFFF), no crema ni gris. La calidez la ponen las fotos y la tinta marrón, no el fondo.

**La regla del mantel en cinta.** El cuadrillé es una cinta fina (10px arriba, 14px en el ticket), nunca un fondo de sección, de botón o de tarjeta.

### Pantallas del local: La comanda

Neutros fríos de mostrador con un único amarillo que señala la acción, y rojo y verde solo para estados.

#### Primary
- **Amarillo yema** (`amarillo-yema`): fondo del botón principal (Cobrar y las acciones que avanzan un pedido), el borde izquierdo de los pedidos Por cobrar y el subrayado de las columnas del tablero. También el texto del estado de conexión sobre carbón. Siempre con texto carbón encima, nunca blanco.

#### Neutral
- **Carbón** (`carbon`): texto principal, franja del encabezado, pestaña elegida, botón oscuro, contorno de foco. Lo que está seleccionado se vuelve carbón.
- **Gris texto** (`gris-texto`): detalles de cada línea, ayudas, metadatos y textos de estado vacío.
- **Gris mostrador** (`gris-mostrador`): fondo de página y cabecera de tablas.
- **Borde** (`borde`): borde de tarjetas, botones, inputs y divisores entre filas.
- **Blanco** (`blanco`): superficie de tarjetas y botones por defecto.
- **Gris sobre carbón** (`gris-sobre-carbon`): texto secundario y enlaces inactivos dentro del encabezado.
- **Crema aviso** (`crema-aviso`, borde `crema-aviso-borde`): avisos informativos.

#### Estados
- **Rojo error** (`rojo-error`, fondo `rojo-error-fondo`, borde `rojo-error-borde`): avisos de error y acciones peligrosas ("Cambiar todos los códigos").
- **Verde ok** (`verde-ok`, fondo `verde-ok-fondo`): borde de los pedidos Listos.

#### Named Rules
**La regla del amarillo que se toca.** El amarillo yema es para lo que se toca y avanza el pedido. Si no es la acción principal de la pantalla, no es amarillo.

**La regla de lo elegido es carbón.** Selección, pestaña activa y página actual se muestran en carbón, no en amarillo.

**La regla del estado con forma.** Rojo y verde nunca son la única señal: el estado también se dice con texto (Por cobrar, En cocina, Listos, completo) o con la columna donde está el pedido.

## Typography

**Display Font:** system-ui (con -apple-system, Segoe UI, Roboto, sans-serif), en los dos alcances
**Body Font:** la misma pila del sistema

**Character:** Una sola familia, la del teléfono de cada uno: carga al instante y se siente familiar. En el bodegón la voz de marca sale del peso: títulos, nombres y precios en 800 y 900 con la interletra cerrada; en la comanda la jerarquía es más sobria, de 400 a 700.

### Hierarchy: Bodegón tomate
- **Número del ticket** (`bodegon-numero`, 900, 5.5rem, 1, −0.04em, cifras tabulares, en tomate): el número que el cliente dice en caja. Lo más grande de todo el producto.
- **Nombre del local** (`bodegon-local`, 900, 1.75rem, 1.1, −0.02em, balanceado): arriba a la izquierda; "Tu pedido" usa el mismo tamaño.
- **Sección** (`bodegon-seccion`, 900, 1.375rem, −0.01em): títulos de categoría y nombre del producto en la hoja.
- **Producto** (`bodegon-producto`, 800, 1.0625rem, 1.25): nombre en la lista; en destacados, carrito y opciones también va en 800.
- **Precio** (`bodegon-precio`, 900, 1.0625rem, tabulares): en la lista va en tinta; en los destacados, en tomate oscuro. El total del carrito sube a 1.25rem.
- **Body** (`bodegon-body`, 400, 16px, 1.45): texto corrido; las pestañas van a 0.95rem en 700 (el peso de todo botón).
- **Secundario** (`bodegon-secundario`, 400, 0.875rem, gris): descripciones cortadas a dos líneas y detalles del carrito.
- **Etiqueta** (`bodegon-etiqueta`, 700, 0.75rem): pastillas "obligatorio" y "completo".

### Hierarchy: La comanda
- **Cifra** (700, 2rem): el total del día en Ventas; las cifras secundarias bajan a 1.3rem.
- **Headline** (700, 1.3rem): título de pantalla. El número de cada pedido en la caja usa 1.4rem.
- **Title** (700, 1.1rem): títulos de sección y del encabezado (1.15rem).
- **Body** (400, 16px, 1.45): texto corrido e inputs (16px para que iPhone no haga zoom).
- **Body strong** (650): nombre de cada línea del pedido.
- **Secundario** (400, 0.875rem, gris texto): detalles y metadatos del pedido.
- **Label** (600, 0.75rem): etiquetas en pastilla.

### Named Rules
**La regla del 900 apretado.** En el bodegón, todo título lleva peso 900 e interletra negativa (−0.01em a −0.04em según el tamaño). Un título en 700 con interletra normal ya es otra marca.

**La regla del número primero.** En cualquier pantalla donde aparezca un pedido, su número es el texto más pesado de ese bloque.

**La regla de una sola familia.** No se suman fuentes web en ningún alcance: el sistema tiene que verse completo sin descargar nada.

## Layout

### Bodegón tomate
Mobile first, una columna con márgenes laterales de 1.25rem. Todo se alinea a una columna de 64rem centrada; carrito y ticket en 40rem.

- **Primera vista:** cinta de cuadrillé (10px más el `safe-area-inset-top`), nombre del local con una línea en gris debajo, el carrusel de destacados, las pestañas de categoría y la lista.
- **Destacados:** fila horizontal con `scroll-snap` de tarjetas de min(300px, 80vw) × 190px separadas 0.75rem, sin barra de scroll. Los elige el local en `config > destacados` (ids separados por coma); solo entran productos con foto, y con menos de dos el carrusel no se muestra.
- **Pestañas:** pegadas arriba al bajar, separadas 1.25rem, se deslizan con el dedo; cada categoría deja 64px de margen de scroll para no quedar debajo.
- **Lista:** filas de al menos 104px con el texto a la izquierda y la foto de 104px a la derecha, divididas por una línea. Sin foto, el "+" queda solo a la derecha y la fila se ve completa igual.
- **Barra del pedido:** fija abajo, botón de 60px a todo el ancho (máx. 40rem); el menú deja 8rem libres abajo mientras la barra está visible.
- **Hoja de opciones:** sube desde abajo a todo el ancho (máx. 92dvh) y hace scroll entera (foto, título y opciones); la X queda pegada arriba y el pie con cantidad y "Agregar" pegado abajo. Desde 700px se centra como diálogo de min(34rem, 94vw).
- **Desde 700px:** encabezado, pestañas y carrusel se alinean con la columna de 64rem. **Desde 1000px:** las categorías van en dos columnas con 3rem de separación.
- **Ritmo:** 0.2, 0.75, 1, 1.25, 1.5 y 2rem; el margen lateral de 1.25rem es constante.

### La comanda
Mobile first, una columna con márgenes de 1rem. Paneles de caja en 80rem; login en 24rem.

- **Caja:** en el celular, pestañas en tres partes iguales y una columna por vez; desde 900px, las tres columnas (Por cobrar, En cocina, Listos) lado a lado y la navegación sube al encabezado.
- **Ventas:** resumen en grilla de 2 (4 desde 600px) con el total ocupando dos lugares; la tabla se vuelve tarjetas por fila bajo 700px.
- **QR:** grilla `auto-fill` de tarjetas de al menos 15rem; al imprimir se ocultan encabezado, avisos y botones.
- **Ritmo:** pasos de 0.25, 0.5, 0.6, 0.75, 0.85, 1 y 1.25rem; 0.75rem entre pedidos.
- **Safe area:** encabezado y barras fijas respetan `env(safe-area-inset-*)` en ambos alcances.

## Elevation & Depth

### Bodegón tomate
Plano y blanco. La lista no tiene tarjetas ni sombras: la separan líneas finas y las fotos. Las sombras aparecen solo en lo que flota o se apoya sobre una foto.

#### Shadow Vocabulary
- **Barra fija** (`box-shadow: 0 -8px 24px rgb(33 23 20 / .08)`): barras de "Ver pedido" y "Confirmar pedido".
- **Etiqueta sobre foto** (`box-shadow: 0 4px 14px rgb(33 23 20 / .18)`): la etiqueta blanca con nombre y precio en cada destacado.
- **Botón cerrar** (`box-shadow: 0 2px 10px rgb(33 23 20 / .2)`): la X blanca que flota sobre la foto de la hoja.
- **Ticket** (`box-shadow: 0 1px 2px rgb(33 23 20 / .06), 0 8px 24px rgb(33 23 20 / .08)`, `--sombra`): la tarjeta del número de pedido.
- **Velo** (`background: rgb(33 23 20 / .55)`): fondo detrás de la hoja.

### La comanda
Casi plano. La profundidad la dan el blanco sobre gris mostrador y el borde fino; la sombra es un susurro de dos capas.

#### Shadow Vocabulary
- **Sombra de tarjeta** (`box-shadow: 0 1px 2px rgb(31 35 40 / .06), 0 2px 8px rgb(31 35 40 / .06)`): pedidos de la caja y tarjetas.

### Named Rules
**La regla de lo que flota.** Solo lo que está fijo o apoyado sobre el contenido lleva sombra marcada. Todo lo demás se apoya en la línea, el borde y el contraste.

## Shapes

**Bodegón tomate.** Generoso y suave, como un plato. Fotos de la lista, formas de pago y botón de la barra en 18px (`--radio`); tarjetas destacadas en 22px; hoja de opciones (arriba en el celular, todas las esquinas como diálogo) y ticket en 24px; botones comunes, avisos, interruptores, caja del alias y etiqueta sobre foto en 14px; "Agregar" en 16px. Círculos de 40 a 44px para el "+", los botones de cantidad y la X. Pastillas para el contador y las etiquetas. Las pestañas no tienen forma: son texto con un subrayado de 3px.

El "+" tomate se monta sobre la esquina inferior derecha de la foto (6px afuera) con un aro blanco de 3px: es la firma de la lista.

**La comanda.** Esquinas suaves, nunca filosas ni infladas: botones e inputs en 10px, tarjetas en 12px, tarjetas de QR en 14px, enlaces de navegación en 8px. El borde izquierdo de 5px de cada pedido codifica su estado: amarillo yema Por cobrar, carbón En cocina, verde Listos.

## Components

### Bodegón tomate (pedir.html)

#### Buttons
Grandes, tocables antes de leerlos, con peso 700.
- **Shape:** 14px, alto mínimo 44px.
- **Principal:** fondo tomate, texto blanco. Al apretarlo pasa a tomate oscuro.
- **Por defecto:** blanco con línea fina; botones de cantidad.
- **Texto:** sin fondo ni borde ("Seguir pidiendo", en gris).
- **Estados:** al tocar se achica a 97% (0.12s); deshabilitado baja a 45%; foco con contorno tomate oscuro de 3px separado 2px.
- **Barra:** 60px, 18px de esquina, 800 a 1.0625rem; "Ver pedido" con el contador a la izquierda (pastilla blanca con número tomate) y el total a la derecha. Entra deslizándose desde abajo (0.3s, `cubic-bezier(.16, 1, .3, 1)`).
- **Agregar:** 56px y 16px de esquina, ocupa el resto del pie de la hoja. Si falta elegir algo no se apaga: pasa a fondo suave con texto tomate oscuro y dice qué falta.

#### Navigation: pestañas de categoría
Texto en gris a 0.95rem con un subrayado transparente de 3px; la categoría actual pasa a tinta con subrayado tomate. Línea fina debajo de toda la fila. Se pegan arriba al bajar y no se achican al tocar.

#### Producto en la lista
Toda la fila es un botón: nombre en 800, descripción en gris cortada a dos líneas, precio en 900 y, a la derecha, la foto de 104px con 18px de esquina y el "+" tomate de 40px encima. Al tocar, la fila toma el fondo suave.

#### Destacado
Tarjeta de foto de 300 × 190 con 22px de esquina, la foto a sangre y una etiqueta blanca de 14px apoyada abajo (0.75rem de margen) con el nombre en 800 y el precio en 900 tomate oscuro.

#### Hoja de opciones
Sube desde abajo (0.35s desde 40% de su alto, misma curva). Foto de 200px arriba si el producto la tiene, con la X blanca flotando encima; cabecera con nombre en 900 y descripción; bloques separados por una franja de 8px de fondo suave con el título en tomate oscuro; grupos con etiqueta "obligatorio" (tinta) o "completo" (verde); opciones en filas de 52px con radios y checks nativos de 22px en tomate, y la elegida en 700. Los interruptores son filas de fondo suave con 14px de esquina.

#### Forma de pago
Fila de 1rem de relleno, borde de 2px en línea y 18px de esquina; la elegida pasa el borde a tomate y el fondo a tomate claro.

#### Ticket
La pantalla final: tarjeta blanca de 24px con la cinta de cuadrillé de 14px arriba, "Tu número de pedido es" en gris, el número en 5.5rem 900 tomate, las instrucciones de pago en 26ch y, si eligió transferencia, la caja del alias en fondo suave.

#### Iconos
Trazos SVG propios (`icono()` en js/dom.js): más, menos, cerrar y volver, en 24 × 24 con trazo de 2.5 redondeado, a 1.25em y en `currentColor`. Sin librerías de iconos.

### La comanda (caja, ventas, QR)

#### Buttons
- **Shape:** 10px, alto mínimo 44px, peso 600.
- **Principal:** amarillo yema con texto carbón. Una por pantalla.
- **Por defecto:** blanco con borde fino (Imprimir).
- **Oscuro:** carbón con texto blanco ("Ver" en Ventas).
- **Peligro:** texto rojo error sobre el botón por defecto.
- **Estados:** al tocar 98%; deshabilitado 45%; foco con contorno carbón de 3px separado 2px.

#### Cards / Containers
Blancas sobre gris mostrador, 12px, borde de 1px, sombra de tarjeta, relleno de 0.85 a 1rem.

#### Inputs / Fields
Blancos, borde fino, 10px, alto mínimo 44px, texto en 16px; foco con contorno carbón de 3px.

#### Navigation
Franja carbón pegada arriba con el título en blanco; enlaces en gris sobre carbón con 8px de esquina y la página actual con fondo blanco al 14%. En el celular baja a una fila propia; desde 900px sube al encabezado. Las pestañas del tablero son tres botones iguales; la elegida es carbón.

#### Pedido en caja
La comanda en sí: tarjeta blanca con el borde izquierdo de 5px del color de su estado, el número en 1.4rem a la izquierda y la mesa en texto a la derecha, metadatos en gris, cada línea con una guía izquierda de 2px y sus opciones debajo, y las acciones abajo con la principal ocupando el ancho.

## Do's and Don'ts

### Do:
- **Do** usar en pedir.html solo los colores de `:root` de `css/pedir.css` (`--tomate`, `--tinta`, `--linea`, ...), y en caja, ventas y QR solo los de `css/estilos.css` (`--oscuro`, `--acento`, `--fondo`, ...).
- **Do** dejar el rojo tomate para lo que se toca y lo elegido, con texto blanco encima; los precios destacados van en tomate oscuro.
- **Do** mostrar la foto de cada plato a 104px con 18px de esquina y el "+" tomate montado en su esquina; sin foto, la fila tiene que verse completa igual.
- **Do** elegir los destacados desde `config > destacados`, con foto y al menos dos.
- **Do** escribir los títulos del bodegón en 900 con interletra negativa.
- **Do** dejar el amarillo yema para la acción principal de cada pantalla del local, con texto carbón encima.
- **Do** mantener todo lo tocable en 44px o más (filas de opción de 52px en el bodegón).
- **Do** escribir las reglas mobile first y agregar las de pantallas grandes al final, dentro de `@media (min-width: ...)`.
- **Do** respetar `env(safe-area-inset-*)` en todo lo que esté pegado arriba o abajo, y apagar las animaciones con `prefers-reduced-motion`.
- **Do** dejar los inputs en 16px para que iPhone no haga zoom.

### Don't:
- **Don't** mezclar los dos sistemas: nada de tomate ni cinta de cuadrillé en la caja, nada de amarillo yema ni franja carbón en pedir.html.
- **Don't** usar el cuadrillé como fondo de una sección, tarjeta o botón: es una cinta fina y nada más.
- **Don't** convertir pedir.html en una carta de delivery: sin buscador, sin tarjetas grises todas iguales, sin rojo por todos lados.
- **Don't** mostrar en pedir.html la mesa del cliente: el cliente anónimo no puede leer su nombre por las reglas RLS de la base.
- **Don't** poner texto blanco sobre el amarillo yema.
- **Don't** sumar fuentes web, librerías de iconos ni frameworks de CSS.
- **Don't** usar el color como única señal de estado: siempre con texto o con la columna.
- **Don't** agregar sombras marcadas a elementos que no flotan sobre el contenido.
- **Don't** escribir colores sueltos fuera de `:root` cuando ya existe un token que sirve.
