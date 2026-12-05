# dev/SET - Pedidos por QR de mesa

## Base de datos (pieza 1)

### En Supabase
1. Crear un proyecto nuevo en supabase.com.
2. SQL Editor > pegar `db/schema.sql` > Run.
3. SQL Editor > pegar `db/datos-prueba.sql` > Run (solo para probar).
4. SQL Editor > pegar `db/pruebas.sql` > Run. Abajo tiene que aparecer una fila `resultado` con `TODAS LAS PRUEBAS OK`. Si algo falla, sale un error en rojo que empieza con `FALLO`. No deja datos: todo se deshace al final.
5. Authentication > desactivar "Allow new users to sign up". Si queda activo, cualquiera podría crearse una cuenta y ver los pedidos.

### En la compu, sin Supabase (PostgreSQL instalado)
```
psql -U postgres -c "create database pedidos_prueba"
psql -U postgres -d pedidos_prueba -f db/local/simular-supabase.sql
psql -U postgres -d pedidos_prueba -f db/schema.sql
psql -U postgres -d pedidos_prueba -f db/pruebas.sql
```
Para volver a empezar: `psql -U postgres -c "drop database pedidos_prueba"`.

## Página del cliente (pieza 2)

- Tests de la lógica del carrito: `npm test` (no instala nada, usa Node).
- Abrirla en la compu: desde la carpeta `devset-pedidos`, correr `python -m http.server 8080` y entrar a
  `http://localhost:8080/pedir.html?mesa=CODIGO`. El `CODIGO` se copia de Table Editor > `mesas` > columna `codigo`.
  No funciona con doble clic en el archivo: los módulos de JavaScript necesitan un servidor.
- Si el QR no trae `?mesa=`, o si Supabase no responde, la página dice "Pedí en caja".

## Panel de caja (pieza 3)

1. Crear la cuenta de la cajera: Supabase > Authentication > Users > Add user > Create new user.
   Email y contraseña de la caja, con "Auto Confirm User" marcado. La contraseña no se anota en ningún archivo del repo.
2. Abrir `http://localhost:8080/caja.html` e ingresar.
3. Columnas: Por cobrar (`nuevo`) > En cocina (`pagado`) > Listos (`listo`). Cocina solo prepara lo que está en "En cocina".
4. Arriba dice "En vivo" si llegan los pedidos al instante. Si dice "Sin tiempo real", igual se actualiza cada 30 segundos.

## QR de mesas (pieza 4)

- Proyecto que ya tenía el schema anterior: correr `db/cambios/01-rotar-codigos.sql` una vez en el SQL Editor.
- Ingresar en `caja.html` > link "QR de mesas" > Imprimir (Ctrl+P). Una tarjeta por mesa.
- Mesa nueva: Table Editor > `mesas` > Insert row, completar solo `nombre`. El código se genera solo.
- "Cambiar todos los códigos": los QR viejos dejan de funcionar. Hacerlo con el local cerrado y reimprimir. Sugerido: una vez al mes.
- Los QR toman la dirección de la página donde se generan: imprimirlos desde la página publicada, no desde localhost.

## Opciones de productos y ventas del día

- Proyecto que ya tenía el schema anterior: correr **`db/cambios/02-opciones-productos.sql`** una vez.
  Solo en la base de prueba: también `db/cambios/03-ejemplos-opciones.sql`, que carga opciones de ejemplo.
- Fotos de demo y destacados (solo base de prueba): correr **`db/cambios/04-fotos-demo.sql`** una vez.
  Pone acentos al menú de prueba, las fotos de `img/demo/` y los destacados del carrusel (`config` > `destacados`).
- **Stock** (link arriba en la caja): la cajera marca lo que se terminó: el producto entero o solo una opción
  (un relleno, sabor, salsa, extra, presentación o ingrediente). Arriba muestra "Ahora sin stock" con todo lo que falta.
  El cliente lo ve como "Sin stock" y no lo puede elegir; un ingrediente sin stock va "sin" eso solo.
  Proyecto que ya tenía el schema anterior: correr **`db/cambios/05-sin-stock.sql`** una vez.
  Proyecto que ya tenía la migración 08: correr **`db/cambios/09-stock-opciones-rellenos.sql`** una vez.
  `activo = false` sigue sirviendo para sacar un producto del menú del todo.
- Columnas de `productos` (se editan en Table Editor; si una lista queda vacía, esa opción no aparece):

  | Columna | Para qué | Ejemplo |
  |---|---|---|
  | `categoria` | Título bajo el que aparece en el menú | `Bebidas` |
  | `ingredientes` | Lo que el cliente puede sacar | `{lechuga,cebolla}` |
  | `extras` | Lo que suma, con precio | `[{"nombre":"Queso","precio":800}]` |
  | `aderezos` | Salsas sin cargo | `{Mayonesa,Ketchup}` |
  | `sabores` | El cliente elige uno (obligatorio) | `{Coca-Cola,Sprite}` |
  | `presentaciones` | Reemplazan al precio | `[{"nombre":"Docena","unidades":12,"precio":12000}]` |
  | `rellenos` | El cliente reparte las unidades de todo lo pedido (3 medias docenas = 18). Docena o más: de a media docena (2 gustos por docena) | `{Carne,Pollo,Humita}` |

- Si el cliente pide varias unidades, puede marcar "Elegir distinto para cada una" (menos en productos con rellenos).
- Antes de confirmar, el cliente puede tocar "Editar" en cualquier producto del pedido y cambiar todo.
- **Ventas** (link arriba en la caja): elegir el día. Suma solo lo cobrado (en cocina, listo o entregado), separado por efectivo y transferencia. Se puede imprimir.
- `config` > `nombre_local`: nombre que ve el cliente arriba en el menú.

### Salida manual
- Cambiar el menú, los precios o el alias: Supabase > Table Editor > `productos` o `config`.
- Ver los pedidos si el panel de caja falla: Table Editor > `pedidos`.

## Pedidos por link, cocina, menú y estado del pedido

Proyecto que ya tenía el schema anterior: correr **`db/cambios/06-parte1-llevar-cocina-menu.sql`** y después
**`db/cambios/06-parte2-crear-pedido.sql`**, una vez cada uno, en ese orden. Después correr `db/pruebas.sql`.

- **Pedidos para retirar o con envío.** La parte 1 crea la mesa especial "Para llevar". Su link sale en `qr.html`
  y va en la bio de Instagram o en el estado de WhatsApp. Ese link **no cambia** al rotar los códigos.
  - El cliente deja nombre y celular (y dirección si es envío). Puede haber muchos pedidos a la vez.
  - Retiro: paga en efectivo al llegar o por transferencia.
  - Envío: por transferencia (se cocina cuando se confirma el pago) o en efectivo al cadete.
    El envío en efectivo entra directo a "En cocina", sin pasar por "Por cobrar". En Ventas cuenta como cobrado;
    si el cadete vuelve sin cobrar, cancelarlo.
  - `config` > `costo_envio`: se suma al total de los envíos (`0` = no se cobra).
  - `config` > `whatsapp_local`: celular del local (ej. `3815551234`). Si está, el cliente ve un botón para mandar el comprobante.
  - `config` > `zonas_envio`: hasta dónde llega el envío, separado por coma (ej. `Yerba Buena, San Miguel de Tucumán`).
    El cliente lo ve como aviso al elegir "Envío a domicilio". Vacío = no se muestra.
    Proyecto que ya tenía la migración 06: correr **`db/cambios/07-parte1-ubicacion-zonas.sql`** y después **`07-parte2-crear-pedido.sql`**.
    Proyecto que ya tenía la migración 07: correr **`db/cambios/08-envio-efectivo.sql`** (envío en efectivo, sin ubicación).
  - Si la caja cancela un pedido por link, el cliente ve "Escribinos por WhatsApp" con un botón al número del local.
  - En la caja, el celular del cliente abre WhatsApp para avisarle o pedirle el comprobante.
- **Estado del pedido.** Después de pedir, el celular del cliente muestra "Esperando el pago", "Lo estamos preparando",
  "¡Tu pedido está listo!"... Se actualiza cada 15 s y sigue ahí aunque recargue la página.
- **Cocina** (`cocina.html`): solo los pedidos cobrados, en letra grande, con el botón "Listo". Suena cuando entra uno.
  En la tablet de la cocina: ingresar primero en `caja.html` y después abrir Cocina.
- **Menú** (`menu.html`): cambiar precios, fotos, opciones y agregar productos. Para sacar uno, destildar "Se muestra en el menú".
  **Solo lo puede guardar el dueño.** Para marcar la cuenta del dueño (una vez), en SQL Editor:
  ```
  update auth.users set raw_app_meta_data = raw_app_meta_data || '{"rol":"dueno"}'
  where email = 'EMAIL_DEL_DUENO';
  ```
  Después, el dueño sale y vuelve a ingresar. La cajera puede ver el menú y marcar stock, pero no cambiar precios.

## Carta de Las Talitas, entrega rápida y colores de la caja

**Cargar todo (una vez, en Supabase > SQL Editor, en este orden):**
1. **`db/cambios/10-entrega-rapida.sql`**: agrega "Listo para entregar" a los productos (lo que llevan los mozos). Si ya habías corrido una versión anterior de este archivo, corrélo de nuevo: vuelve a **un pedido abierto por mesa**.
2. **`db/catalogo-las-talitas.sql`**: carga la carta (56 productos), saca del menú los productos de demo (no los borra) y elige los recomendados. Si se corre dos veces, avisa y no carga nada.
3. **`db/cambios/11-mozos-y-opciones.sql`**: separa lo que llevan los mozos (columna nueva en pedidos) y carga en la carta los ingredientes para sacar, el sabor de la gaseosa de las promos y una foto para cada producto. Se puede correr de nuevo.
4. Opcional: **`db/pruebas.sql`** tiene que terminar en `TODAS LAS PRUEBAS OK` (no deja nada guardado).

**A revisar con el local:**
- Empanadas: la carta dice "consultar variedades". Quedaron Carne, Pollo, Jamón y queso y Humita: cambiarlos en `menu.html` > Empanadas al horno > Rellenos.
- Bebidas: la carta no las tiene. Quedaron la gaseosa y el agua de demo, con precios de demo.
- Los agregados de los sándwiches (cebolla caramelizada, salteña, ají, cebolla en vinagre) se cargaron sin cargo.
- Fotos: todos los productos tienen una foto **de muestra** (Unsplash y Wikimedia Commons, con sus autores en `img/demo/creditos.html`). Hay que cambiarlas por fotos del local (`menu.html` > Foto). Si un producto nuevo no tiene foto, se ve el dibujo de su categoría.
- Sabores de la gaseosa de las promos: Coca-Cola, Coca-Cola Zero, Sprite y Fanta. Confirmar con el local y cambiarlos en `menu.html` > Sabores.
- Ingredientes que se pueden sacar: los que dice la carta en cada hamburguesa y promo. Se agregan o quitan en `menu.html` > Ingredientes que se pueden sacar.

**Entrega rápida: lo que llevan los mozos (postres, bebidas, lo que ya está hecho):**
- En `menu.html`, cada producto tiene la casilla **Listo para entregar**. La carta ya la trae marcada en postres y bebidas.
- Un pedido de solo esas cosas va **arriba** en "Por cobrar", con un borde verde y "Entrega rápida". Al tocar **Cobrado** pasa directo a **Listos** (no pasa por cocina).
- Si un pedido mezcla cosas (una promo y una chocotorta), la tarjeta dice en verde "Cuando pague, los mozos llevan ya: 1 Chocotorta". Al cobrarlo, la comida va a cocina y la chocotorta aparece **aparte en Listos** con el botón **Ya lo llevaron**. La cocina ve la chocotorta apagada con "Lo llevan los mozos".
- **Solo en las mesas.** En retiro y envío no hay mozos: la bebida o el postre sale junto con la comida (la cocina lo ve apagado con "Lo pone la caja al entregar") y nunca dice "ya está pago". Un pedido por link que es solo bebida o postre igual salta la cocina: al cobrarlo va directo a Listos.
- Funciona también con pedidos hechos antes: la caja mira qué productos son hoy "Listo para entregar".
- Envío en efectivo de solo cosas ya hechas: entra directo a Listos.

**Colores de la caja y la cocina según de dónde viene el pedido:**
- **En el local** (mesa): tarjeta blanca con la mesa en negro.
- **De afuera** (retira o envío): tarjeta celeste con "Retira · de afuera" o "Envío · de afuera" en azul.

## Diseño de la página del cliente y prueba A/B

- La página del cliente sigue el estilo de los kioscos de comida rápida: categorías en una columna a la izquierda, productos en mosaicos con foto y precio en negrita, el producto a pantalla completa en el celular, el **total a pagar** en una caja mostaza y el **monto** resaltado en el número de pedido.
- Se comparó con el diseño anterior en una prueba A/B de diseño (misma carta, mismo recorrido, celular y compu). Ganó el nuevo en 15 de 19 mediciones: resultados en **`docs/prueba-ab.md`**.

## Stock general y número de pedido

- **Stock > En todos los productos:** lo que se repite en varios productos (Doble, Cheddar, Coca-Cola, Panceta…) se toca una vez y queda sin stock en todos. Por ejemplo, si no hay para hacer dobles, se toca "Doble" y ninguna hamburguesa se puede pedir doble.
- **El número de pedido del cliente:** cuando la caja lo cobra, desaparecen las instrucciones de pago (salvo el envío en efectivo, que se le paga al cadete). Cuando se marca **Entregado**, a los 5 segundos el celular vuelve solo al menú, listo para otro pedido.

## Avisarle al cliente cuando cambia su pedido

- **WhatsApp desde la caja:** en los pedidos por link (retiro o envío) cobrados o listos aparece el botón verde **Avisar que lo preparamos** o **Avisar que está listo**. Abre el chat del cliente con el mensaje ya escrito; la cajera aprieta **Enter**. Después queda "Avisado por WhatsApp · reenviar" (se guarda en esa compu).
  - En la compu se abre en la **app de WhatsApp** (gratis en Microsoft Store, se vincula con el QR igual que WhatsApp Web): cambia de chat al instante, en la misma ventana. WhatsApp Web no sirve para esto porque no deja reusar su pestaña y abre una nueva en cada aviso.
  - No se manda solo a propósito: un programa que apriete "Enviar" en WhatsApp Web va contra las reglas de WhatsApp y le pueden bloquear el número al local. Para mensajes 100 % automáticos hay que usar la API oficial de WhatsApp Business (Meta), que es paga y necesita verificar el negocio.
- **Notificaciones en el celular del cliente:** en el ticket aparece **Avisarme cuando esté listo**. Si acepta, el celular le avisa cuando se confirma el pago, cuando está listo o si se cancela, aunque esté usando otra app (`js/avisos.js` y `sw.js`).
  - Funciona mientras la página siga abierta en el navegador; con el navegador cerrado no llega (para eso haría falta un servidor con Web Push).
  - En iPhone solo funciona si la página está agregada a la pantalla de inicio; en Safari común el botón no aparece.
  - Necesita https (GitHub Pages lo tiene). No hay que correr nada en Supabase.

## Usuarios, stock más rápido y promos por hamburguesa

**Correr en Supabase > SQL Editor:** **`db/cambios/12-usuarios-y-piezas.sql`** (después de la 11). Se puede correr de nuevo. Sin esto todo sigue andando como antes, pero no aparece la página Usuarios ni la opción de cada hamburguesa.

- **Cada usuario ve solo sus páginas.** El dueño (la cuenta marcada con `"rol":"dueno"`, ver más arriba) ve todo y tiene la página nueva **Usuarios** (`usuarios.html`). Ahí elige qué ve cada cuenta: por ejemplo la caja solo Pedidos y Stock, la cocina solo Cocina. Las cuentas se crean en **Supabase > Authentication > Users > Add user**. Al ingresar, cada uno va directo a su página y arriba solo ve sus botones. Una cuenta que no está en la lista ve todo menos Usuarios.
  - Ordena las pantallas, no es un candado de la base: una cuenta logueada que use la API a mano igual puede leer pedidos. Menú y precios siguen siendo solo del dueño (eso sí lo controla la base).
- **Stock:** buscador arriba (por producto o por lo que lleva: "jamón", "doble", "coca") y cada categoría plegada con una flecha para abrir solo la que hace falta. Dice cuántos productos tiene y cuántos con faltantes. Letra más oscura y fichas con fondo.
- **Ventas:** el último pedido aparece arriba.
- **Caja y cocina:** lo que eligió el cliente va un renglón por cosa: **SIN** en rojo, **CON** en verde, sabor y salsas con su etiqueta.
- **Promos de 2 hamburguesas:** en **Menú > Opciones**, "¿Cuántas hamburguesas trae?" (la migración ya pone 2 en las promos de Las Talitas). Con 2, el cliente elige qué le saca a cada una ("Hamburguesa 1: sin cheddar") y la cocina lo ve así.
- **Pedido del cliente:** "Seguir pidiendo" es un botón amarillo bien visible.
