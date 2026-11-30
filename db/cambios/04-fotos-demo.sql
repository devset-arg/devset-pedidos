-- SOLO PARA LA DEMO: pone fotos de ejemplo (img/demo/) a los productos de datos-prueba.sql.
-- Las fotos son de Unsplash (licencia libre), no son del local. Ver img/demo/LEEME.md.
-- Para el local real: cargar sus fotos y poner la direccion en productos > foto_url.
-- Si un producto no tiene foto (foto_url vacio), el menu lo muestra igual, sin foto.

-- 1. Acentos del menu de prueba (las bases viejas los tienen sin acento).
--    Los pedidos ya hechos no cambian: guardan su propia copia del nombre.
update productos set nombre = 'Hamburguesa clásica' where nombre = 'Hamburguesa clasica';
update productos set descripcion = 'Lomo, jamón, queso, huevo, lechuga y tomate',
  ingredientes = '{"jamón","queso","huevo","lechuga","tomate"}' where nombre = 'Lomito completo';
update productos set rellenos = '{"Carne","Pollo","Jamón y queso","Humita"}' where nombre = 'Empanadas';
update productos set extras = '[{"nombre":"Jamón","precio":1200},{"nombre":"Morrón","precio":800}]',
  aderezos = '{"Ají picante","Orégano extra"}' where nombre = 'Pizza muzzarella';
update productos set descripcion = 'Porción grande' where nombre = 'Papas fritas';

-- 2. Fotos.
update productos set foto_url = 'img/demo/hamburguesa.jpg' where nombre = 'Hamburguesa clásica';
update productos set foto_url = 'img/demo/lomito.jpg'      where nombre = 'Lomito completo';
update productos set foto_url = 'img/demo/empanadas.jpg'   where nombre = 'Empanadas';
update productos set foto_url = 'img/demo/pizza.jpg'       where nombre = 'Pizza muzzarella';
update productos set foto_url = 'img/demo/papas.jpg'       where nombre = 'Papas fritas';
update productos set foto_url = 'img/demo/gaseosa.jpg'     where nombre = 'Gaseosa 500 ml';
update productos set foto_url = 'img/demo/agua.jpg'        where nombre = 'Agua 500 ml';

-- Destacados (las tarjetas grandes con foto de arriba del menu): id separados por coma.
-- Para el local real: Table Editor > config > destacados, poner los id que quieran mostrar.
insert into config (clave, valor)
  select 'destacados', string_agg(id::text, ',' order by id)
  from productos where nombre in ('Empanadas', 'Pizza muzzarella', 'Papas fritas')
on conflict (clave) do update set valor = excluded.valor;
