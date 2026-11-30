# Guía: configurar WhatsApp Business para pedidos

Objetivo: que el cliente siga pidiendo por WhatsApp como siempre (o más fácil) y que la cajera conteste menos y más rápido. No usa la API ni bots: todo es configuración de la app **WhatsApp Business**, gratis.

> Los menús y funciones de la app cambian seguido. Si algún nombre no coincide, buscarlo en el Centro de ayuda: faq.whatsapp.com (sección WhatsApp Business). Los límites (cantidad de etiquetas, respuestas rápidas, dispositivos vinculados) también hay que verificarlos ahí, no los anotamos porque cambian.

Lo que está entre `[CORCHETES]` se completa con datos del local. No inventar costos de envío ni tiempos: preguntárselos al dueño.

---

## 0. Antes de empezar

- **Número de pruebas:** hacer todo primero en el número de WhatsApp Business de dev/SET. Usar un segundo celular como "cliente".
- **Si el local usa WhatsApp común:** al pasarse a Business se pueden conservar los chats, pero **primero** hay que hacer una copia de seguridad (WhatsApp > Ajustes > Chats > Copia de seguridad) y hacerlo con la cajera presente, con el local cerrado. Seguir los pasos de la app al verificar el mismo número.
- Casi todo está en **Ajustes > Herramientas para la empresa**. En algunas versiones está en el menú ⋮ (Android) o en la pestaña de herramientas.

---

## 1. Perfil de empresa

Herramientas para la empresa > **Perfil de empresa**.

- Nombre: `[NOMBRE DEL LOCAL]`
- Categoría: Restaurante / Comida
- Descripción: `Hamburguesas, lomitos, empanadas y pizzas. Pedí por acá: tocá el ícono de la tienda para ver el menú.`
- Dirección: `[DIRECCIÓN]`
- **Horario de atención:** cargarlo bien, porque el mensaje de ausencia lo usa.

---

## 2. Catálogo con carrito

Herramientas para la empresa > **Catálogo** > Agregar artículo nuevo.

Por cada producto: foto, nombre, precio y descripción corta. Revisar que en la configuración del catálogo el **carrito** esté activado.

Cómo lo usa el cliente: toca el ícono de la tienda arriba en el chat, elige productos, "Agregar al carrito", y lo envía. A la cajera le llega **un solo mensaje** con productos, cantidades y total estimado.

**Limitación:** el catálogo de la app no tiene opciones como el sistema de mesas (sin cebolla, sabores, rellenos). Por eso:

- Cargar cada presentación como un artículo aparte: `Empanadas - unidad`, `Empanadas - media docena`, `Empanadas - docena`, `Gaseosa 500 ml`.
- En la descripción de esos artículos poner: `Escribí en el mensaje qué rellenos querés` / `Escribí qué sabor querés`.
- El mensaje de bienvenida (punto 3) ya le pide al cliente que aclare estas cosas.

**Mantenimiento:** cuando cambian los precios en el local, hay que cambiarlos acá **y** en Supabase (son dos lugares distintos). Anotarlo en la lista de tareas del mantenimiento.

---

## 3. Mensaje de bienvenida

Herramientas para la empresa > **Mensaje de bienvenida** > activar. Se manda solo cuando alguien escribe por primera vez o después de un tiempo sin escribir.

Texto:

```
¡Hola! Gracias por escribir a [NOMBRE DEL LOCAL].
Para que tu pedido salga más rápido, mandanos todo en un solo mensaje:

1. Qué querés (tocá el ícono de la tienda arriba para ver el menú y armar el carrito)
2. Aclaraciones: sin cebolla, sabor de la gaseosa, rellenos de las empanadas
3. Retiro en el local o envío (si es envío, tu dirección)
4. Cómo pagás: efectivo o transferencia

Te confirmamos el total y el tiempo apenas lo veamos.
```

---

## 4. Mensaje de ausencia

Herramientas para la empresa > **Mensaje de ausencia** > activar > Horario: **Fuera del horario de atención** (usa el horario del perfil).

```
¡Hola! Ahora estamos cerrados. Abrimos [DÍAS Y HORARIO].
Dejanos tu pedido completo y te lo confirmamos apenas abramos.
```

---

## 5. Respuestas rápidas

Herramientas para la empresa > **Respuestas rápidas** > agregar. En el chat, la cajera escribe `/` y elige la respuesta: un toque en vez de escribir.

| Atajo | Texto |
|---|---|
| `/menu` | `Este es nuestro menú. También lo ves tocando el ícono de la tienda arriba del chat.` (adjuntar foto del menú) |
| `/envio` | `Hacemos envíos a [ZONAS]. El costo es [COSTO]. Si preferís, podés retirar en [DIRECCIÓN].` |
| `/demora` | `Ahora estamos tardando unos [MINUTOS] minutos. ¡Gracias por la paciencia!` |
| `/alias` | `Podés transferir al alias [ALIAS] a nombre de [TITULAR]. Mandanos el comprobante por acá.` |
| `/faltan` | `Para tomar tu pedido nos falta saber: ¿retirás o es con envío? ¿Pagás en efectivo o transferencia?` |
| `/confirmado` | `¡Listo! Tu pedido quedó confirmado. Total: $___. Sale en unos ___ minutos.` |
| `/listo` | `¡Tu pedido ya está listo para retirar!` |
| `/encamino` | `¡Tu pedido ya salió! Llega en unos minutos.` |

`/confirmado` tiene espacios para completar a mano: el total y el tiempo cambian en cada pedido.

---

## 6. Etiquetas

Las etiquetas pintan cada chat con un color. En hora pico la cajera filtra por etiqueta y ve qué le falta contestar o cobrar.

Crear (o renombrar las que vienen por defecto):

| Etiqueta | Cuándo se pone |
|---|---|
| **Nuevo** | Llegó el pedido y todavía no se confirmó |
| **En preparación** | Se confirmó y está en cocina |
| **Enviado / Para retirar** | Salió el delivery o está esperando en el mostrador |
| **Pagado** | Ya se cobró (efectivo o comprobante verificado) |

Para poner una: mantener apretado el chat > ícono de etiqueta. Para filtrar: en la lista de chats, elegir la etiqueta.

---

## 7. Segunda pantalla (opcional, la que más ayuda en hora pico)

WhatsApp Business permite **vincular dispositivos** (Ajustes > Dispositivos vinculados): con WhatsApp Web o la app de escritorio, otra persona (el dueño, un ayudante) contesta desde una compu o tablet con el mismo número mientras la cajera atiende el mostrador. Verificar en el Centro de ayuda cuántos dispositivos se pueden vincular hoy.

---

## 8. QR para que escriban

En el perfil de empresa o en Herramientas para la empresa hay un **enlace corto / código QR** para que te escriban. Sirve para Instagram, la bolsa del delivery o un cartel. Opcional: configurarlo con el mensaje `Hola, quiero hacer un pedido`.

> No confundir con los QR de mesa del sistema: esos llevan a la página de pedidos para comer en el local. Este abre el chat de WhatsApp para pedir delivery o para retirar.

---

## 9. Probarlo (con dos celulares)

Desde el celular "cliente":

- [ ] Escribir "hola" por primera vez: llega el mensaje de bienvenida.
- [ ] Tocar el ícono de la tienda, agregar 2 productos al carrito y enviarlo: al local le llega un solo mensaje con el total.
- [ ] Cambiar la hora del horario de atención para que quede "cerrado" y escribir: llega el mensaje de ausencia. Después volver el horario a como estaba.

Desde el celular del local:

- [ ] Escribir `/` en un chat: aparecen las respuestas rápidas.
- [ ] Ponerle la etiqueta "Nuevo" al chat y filtrar por ella.
- [ ] (Si se usa) abrir WhatsApp Web vinculado y contestar desde la compu.

---

## Salida manual

Si algo de esto falla (el catálogo no carga, se borra una respuesta rápida), el local sigue atendiendo como antes: el cliente escribe y la cajera contesta a mano. Nada de esto es obligatorio para recibir pedidos.

## Lo que esto NO hace

- Los pedidos de WhatsApp **no** entran al panel de caja ni a "Ventas": eso es solo para los pedidos de mesa por QR. Los de WhatsApp se ordenan con etiquetas.
- No hay bot ni respuestas automáticas fuera de bienvenida y ausencia. Para eso hace falta la API oficial de WhatsApp (tiene costo por mensaje y requiere verificar el negocio); lo evaluamos solo si esto no alcanza.
