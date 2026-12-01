# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Cliente en la mesa.** Escanea el QR de su mesa con el celular, arma el pedido y lo confirma sin levantarse. Usa su propio teléfono, a una mano, muchas veces con poca señal y con la comida, la charla o los chicos alrededor. No instala nada y no tiene cuenta.
- **Cajera.** Atiende el mostrador con una compu o tablet (`caja.html`, `ventas.html`, `qr.html`). Cobra en efectivo o verifica transferencias, pasa pedidos a cocina, los marca listos y al final del día mira lo vendido. Trabaja con interrupciones constantes: mira la pantalla de reojo entre cliente y cliente.

## Product Purpose

Sistema de pedidos por QR de mesa para un local de comida de Tucumán (hamburguesas, lomitos, empanadas, pizzas, bebidas). El cliente pide desde la mesa; la caja recibe el pedido con número, lo cobra y lo manda a cocina.

Éxito, según el local:
- **Menos fila en caja:** la gente pide desde la mesa en vez de hacer cola para pedir.
- **Menos errores:** el pedido llega exacto (sin cebolla, sabor de la gaseosa, reparto de rellenos en la docena de empanadas).
- **Cobro más ordenado:** la cajera sabe qué está cobrado y cierra las ventas del día sin cuentas a mano.

## Positioning

No es una app de delivery ni una carta digital genérica: está hecha para el circuito real de un local chico de Tucumán. Pago en caja con número de pedido (efectivo o transferencia con comprobante), el pedido no se prepara hasta que la caja confirma el pago, y el menú entiende cómo se pide acá: empanadas por unidad, media docena o docena con los rellenos repartidos, "sin cebolla", aderezos sin cargo, sabor de la gaseosa.

## Operating Context

- **Flujo del cliente:** QR de mesa → `pedir.html?mesa=CODIGO` → menú por categorías → hoja de opciones por producto → carrito → elegir efectivo o transferencia → número de pedido (y alias si transfiere) → paga en caja.
- **Flujo de caja:** login → tablero en tres columnas: Por cobrar (`nuevo`) → En cocina (`pagado`) → Listos (`listo`) → entregado. Indicador "En vivo" o "Sin tiempo real" (en ese caso refresca cada 30 s).
- **Ventas del día:** elige un día, suma solo lo cobrado, separado por efectivo y transferencia. Se imprime.
- **QR de mesas:** una tarjeta por mesa para imprimir (Ctrl+P). Rotar códigos invalida los QR viejos; se hace con el local cerrado.
- **Cocina:** pantalla propia (`cocina.html`) con solo lo cobrado (`pagado`) y el botón Listo.
- **Para llevar:** link fijo (mesa `para_llevar`) para Instagram/WhatsApp; retiro o envío, con nombre y celular. El cliente ve el estado de su pedido en el celular.
- **Señal:** el cliente puede estar con poca señal; si Supabase no responde o el QR no trae mesa, la página dice "Pedí en caja".
- Menú y precios: los cambia el dueño en `menu.html` (cuenta con rol dueño). Alias y nombre del local: Supabase > Table Editor.

## Capabilities and Constraints

- **Stack fijo:** HTML, CSS y JavaScript sin framework ni build, módulos ES nativos, una sola hoja `css/estilos.css`. **No se agregan librerías nuevas.** Backend en Supabase (Postgres, RLS, Realtime, Auth). Tests con `node --test`.
- **Lo mantienen tres estudiantes de primer año.** Todo cambio tiene que poder leerse y modificarse con conocimientos básicos: nombres en castellano, comentarios claros, nada de abstracciones ingeniosas.
- La base calcula el total y valida opciones; el navegador nunca es la fuente de verdad del precio.
- Opciones de producto: ingredientes para quitar, extras con precio, aderezos gratis, sabor obligatorio, presentaciones que reemplazan el precio, rellenos a repartir, y "elegir distinto para cada unidad".
- Terminología del producto (usarla tal cual): pedido, número de pedido, mesa, caja, Por cobrar, En cocina, Listos, efectivo, transferencia, alias, comprobante, presentación, rellenos, aderezos, extras.
- Voz: castellano rioplatense con voseo ("Hacé tu pedido", "Pedí en caja", "Elegí un sabor").

## Brand Commitments

No hay marca real todavía: el sistema se va a usar primero como **demo**. El nombre que ve el cliente sale de `config.nombre_local`. No hay logo ni colores obligatorios; el amarillo actual (`#FFC400`) no tiene marca detrás. La dirección visual queda abierta y se decide en el trabajo de diseño, no acá.

## Evidence on Hand

- Menú de ejemplo en `db/datos-prueba.sql`, con **precios inventados**, no del local.
- No hay fotos de productos, testimonios, clientes, métricas ni datos de uso reales. No inventarlos en la demo como si fueran reales.

## Product Principles

1. **Funciona con mala señal.** El pedido del cliente no se pierde ni se duplica por una conexión lenta; cada estado de carga y error dice qué hacer.
2. **El pedido llega exacto.** Las opciones se eligen sin ambigüedad y la caja las lee de un vistazo.
3. **La cajera ve en un segundo qué hacer ahora.** Estado de cada pedido y de la conexión, legible de reojo y a distancia.
4. **Simple de mantener.** Si una mejora exige un framework, una librería o código que un estudiante de primer año no puede seguir, no va.
5. **Lo que dice la pantalla es verdad.** Totales, estados y "En vivo" reflejan lo que tiene la base.

## Accessibility & Inclusion

- Cliente: celulares de todo tipo, incluso viejos y con pantalla chica; uso a una mano; objetivos táctiles de al menos 44 px; texto legible con luz de salón o de calle.
- Cajera: legible a distancia de brazo en tablet o compu, con interrupciones; los estados no dependen solo del color.
- Sin estándar formal exigido; apuntar a WCAG 2.2 AA como piso razonable.
