-- Carta de la sucursal Las Talitas, cargada como productos.
-- Correr una vez en Supabase > SQL Editor, DESPUES de db/cambios/10-entrega-rapida.sql.
-- Todo va en una transaccion: si algo falla, no se carga nada.
--
-- Que hace:
-- 1) Saca del menu los productos de demo (no los borra: los pedidos viejos los nombran).
-- 2) Carga la carta: 56 productos en el orden de la carta (el menu muestra las categorias en ese orden).
-- 3) Elige los destacados de arriba del menu y marca como "listo para entregar" postres y bebidas.
--
-- A revisar con el local (ver README):
-- - Empanadas: la carta dice "consultar variedades". Quedan Carne, Pollo, Jamon y queso y Humita;
--   cambiarlos en menu.html > Empanadas al horno > Rellenos.
-- - Bebidas: la carta no las tiene. Quedan la gaseosa y el agua de demo, con precios de demo.
-- - Los agregados de los sandwiches (cebolla caramelizada, salteña, aji, cebolla en vinagre) se cargan sin cargo.
-- - Fotos: todas son de muestra (img/demo/LEEME.md) hasta que el local suba las suyas.
-- - Sabores de la gaseosa de las promos: Coca-Cola, Coca-Cola Zero, Sprite y Fanta (a confirmar).

begin;

-- Si ya se corrio, no se carga dos veces.
do $$
begin
  if exists (select 1 from productos where nombre = 'Opción 5.0') then
    raise exception 'La carta de Las Talitas ya esta cargada';
  end if;
end $$;

-- 1. Productos de demo: dejan de mostrarse.
update productos set activo = false
where nombre in ('Hamburguesa clásica', 'Lomito completo', 'Empanadas', 'Pizza muzzarella',
                 'Papas fritas', 'Gaseosa 500 ml', 'Agua 500 ml');

-- 2. La carta. precio = el mas barato (con presentaciones se cobra el de cada presentacion).
insert into productos (nombre, descripcion, categoria, precio, foto_url, aderezos, sabores, presentaciones, rellenos, listo_para_entregar) values
  ('Promo 2 hamburguesas', '2 hamburguesas doble carne con salsa barbacoa y doble cheddar, con papas.', 'Promos', 16000, '',
   '{}', '{}', '[]', '{}', false),
  ('Promo 2 La Mantequita', '2 hamburguesas doble carne, doble cheddar, pan al revés, barbacoa y cebollita, con papas.', 'Promos', 16000, '',
   '{}', '{}', '[]', '{}', false),
  ('Promo 2 hamburguesas + gaseosa', '2 hamburguesas doble carne, doble cheddar, cebolla caramelizada, bacon y salsa barbacoa, con papas, y 1 gaseosa de 1,5 l.', 'Promos', 22000, '',
   '{}', '{}', '[]', '{}', false),
  ('Promo napolitana para 2 + gaseosa', '1 napolitana para 2 y 1 gaseosa de 1,5 l.', 'Promos', 24000, '',
   '{}', '{}', '[]', '{}', false),
  ('Promo mexicano para 2 + gaseosa', '1 mexicano para 2 y 1 gaseosa de 1,5 l.', 'Promos', 25000, '',
   '{}', '{}', '[]', '{}', false),
  ('Promo 2 milanesas + gaseosa', '2 milanesas comunes y 1 gaseosa de 1,5 l.', 'Promos', 19500, '',
   '{}', '{}', '[]', '{}', false),
  ('Hamburguesa clásica', 'Verduras, aderezo y queso blanco. Con papas.', 'Hamburguesas', 8000, 'img/demo/hamburguesa.jpg',
   '{}', '{}', '[{"nombre": "Simple", "unidades": 1, "precio": 8000}, {"nombre": "Doble", "unidades": 1, "precio": 9000}]', '{}', false),
  ('Cheese burger', 'Medallón con doble cheddar. Con papas.', 'Hamburguesas', 8500, '',
   '{}', '{}', '[{"nombre": "Simple", "unidades": 1, "precio": 8500}, {"nombre": "Doble", "unidades": 1, "precio": 9500}]', '{}', false),
  ('Queso y panceta', 'Cheddar, panceta, salsa barbacoa y cebollita caramelizada. Con papas.', 'Hamburguesas', 9000, '',
   '{}', '{}', '[{"nombre": "Simple", "unidades": 1, "precio": 9000}, {"nombre": "Doble", "unidades": 1, "precio": 10000}]', '{}', false),
  ('Crispy', 'Cheddar, panceta, cebolla crispy y salsa Ohana. Con papas.', 'Hamburguesas', 10000, '',
   '{}', '{}', '[{"nombre": "Simple", "unidades": 1, "precio": 10000}, {"nombre": "Doble", "unidades": 1, "precio": 11000}]', '{}', false),
  ('Ahumada', 'Doble medallón con muzzarella, cebolla crispy, morrones asados y salsa de ajo. Con papas.', 'Hamburguesas', 12500, '',
   '{}', '{}', '[]', '{}', false),
  ('Criolla', 'Doble medallón, queso tybo, jamón, huevo, lechuga, tomate, salsa criolla y aderezos. Con papas.', 'Hamburguesas', 10500, '',
   '{}', '{}', '[]', '{}', false),
  ('Big Ohana', 'Doble medallón, cheddar, lechuga, tomate, cebolla morada, pepinillos y salsa Ohana. Con papas.', 'Hamburguesas', 11000, '',
   '{}', '{}', '[]', '{}', false),
  ('Ohana ruculenta', 'Doble medallón con cheddar y queso tybo, tomate, rúcula, mayonesa, cebolla grillada y pan con manteca. Con papas.', 'Hamburguesas', 13000, '',
   '{}', '{}', '[]', '{}', false),
  ('Americana triple', 'Triple carne, triple queso, huevo, bacon y barbacoa. Con papas.', 'Hamburguesas', 14000, '',
   '{}', '{}', '[]', '{}', false),
  ('Ohana cuádruple', 'Cuádruple carne, cuádruple queso, pepinillo, bacon y salsa Ohana. Con papas.', 'Hamburguesas', 16000, '',
   '{}', '{}', '[]', '{}', false),
  ('Boom baño con cheddar', 'Doble carne, cebolla caramelizada, panceta, salsa barbacoa y cheddar. Con papas.', 'Hamburguesas', 16000, '',
   '{}', '{}', '[]', '{}', false),
  ('Opción 5.0', '5 medallones, cheddar, panceta y ketchup. Con papas.', 'Hamburguesas', 19000, '',
   '{}', '{}', '[]', '{}', false),
  ('Sándwich de milanesa', 'Común o especial (jamón, queso y huevo), con o sin papas.', 'Sándwiches', 8500, '',
   '{"Cebolla caramelizada","Salsa salteña","Ají","Cebolla en vinagre"}', '{}', '[{"nombre": "Común", "unidades": 1, "precio": 8500}, {"nombre": "Común con papas", "unidades": 1, "precio": 12000}, {"nombre": "Especial (jamón, queso y huevo)", "unidades": 1, "precio": 10500}, {"nombre": "Especial con papas", "unidades": 1, "precio": 14000}]', '{}', false),
  ('Sándwich de lomo', 'Común o especial (jamón, queso y huevo), con o sin papas.', 'Sándwiches', 11500, 'img/demo/lomito.jpg',
   '{"Cebolla caramelizada","Salsa salteña","Ají","Cebolla en vinagre"}', '{}', '[{"nombre": "Común", "unidades": 1, "precio": 11500}, {"nombre": "Común con papas", "unidades": 1, "precio": 15000}, {"nombre": "Especial (jamón, queso y huevo)", "unidades": 1, "precio": 14000}, {"nombre": "Especial con papas", "unidades": 1, "precio": 17500}]', '{}', false),
  ('Sándwich de matambre', 'Común o especial (jamón, queso y huevo), con o sin papas.', 'Sándwiches', 11500, '',
   '{"Cebolla caramelizada","Salsa salteña","Ají","Cebolla en vinagre"}', '{}', '[{"nombre": "Común", "unidades": 1, "precio": 11500}, {"nombre": "Común con papas", "unidades": 1, "precio": 15000}, {"nombre": "Especial (jamón, queso y huevo)", "unidades": 1, "precio": 14000}, {"nombre": "Especial con papas", "unidades": 1, "precio": 17500}]', '{}', false),
  ('Sándwich de molida', 'Común o especial (jamón, queso y huevo), con o sin papas.', 'Sándwiches', 4500, '',
   '{"Cebolla caramelizada","Salsa salteña","Ají","Cebolla en vinagre"}', '{}', '[{"nombre": "Común", "unidades": 1, "precio": 4500}, {"nombre": "Común con papas", "unidades": 1, "precio": 8000}, {"nombre": "Especial (jamón, queso y huevo)", "unidades": 1, "precio": 7000}, {"nombre": "Especial con papas", "unidades": 1, "precio": 10500}]', '{}', false),
  ('Papas clásicas', '', 'Papas', 9000, 'img/demo/papas.jpg',
   '{}', '{}', '[]', '{}', false),
  ('Papas clásicas XL', '', 'Papas', 12000, '',
   '{}', '{}', '[]', '{}', false),
  ('Papas gratinadas', '', 'Papas', 11000, '',
   '{}', '{}', '[]', '{}', false),
  ('Papas a caballo', '', 'Papas', 11000, '',
   '{}', '{}', '[]', '{}', false),
  ('Papas con jamón, queso y huevo', '', 'Papas', 13000, '',
   '{}', '{}', '[]', '{}', false),
  ('Papas con cheddar, panceta y verdeo', '', 'Papas', 14000, '',
   '{}', '{}', '[]', '{}', false),
  ('Milanesa común', 'Con papas.', 'Al plato', 13000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 13000}, {"nombre": "Para 2", "unidades": 1, "precio": 20000}]', '{}', false),
  ('Milanesa napolitana', 'Con papas.', 'Al plato', 13000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 13000}, {"nombre": "Para 2", "unidades": 1, "precio": 22000}]', '{}', false),
  ('Milanesa napolitana con cheddar', 'Con papas.', 'Al plato', 15000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 15000}, {"nombre": "Para 2", "unidades": 1, "precio": 25000}]', '{}', false),
  ('Milanesa fugazzeta', 'Con papas.', 'Al plato', 13000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 13000}, {"nombre": "Para 2", "unidades": 1, "precio": 22000}]', '{}', false),
  ('Milanesa provenzal', 'Con papas.', 'Al plato', 13000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 13000}, {"nombre": "Para 2", "unidades": 1, "precio": 22000}]', '{}', false),
  ('Milanesa calabresa', 'Con papas.', 'Al plato', 15000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 15000}, {"nombre": "Para 2", "unidades": 1, "precio": 24000}]', '{}', false),
  ('Milanesa con rúcula', 'Con papas.', 'Al plato', 15000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 15000}, {"nombre": "Para 2", "unidades": 1, "precio": 24000}]', '{}', false),
  ('Napolitana de molida', 'Con papas.', 'Al plato', 11000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 11000}, {"nombre": "Para 2", "unidades": 1, "precio": 18000}]', '{}', false),
  ('Mexicano', 'Con papas.', 'Al plato', 14000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 14000}, {"nombre": "Para 2", "unidades": 1, "precio": 23000}]', '{}', false),
  ('Matambre a la napolitana', '', 'Al plato', 17000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 17000}, {"nombre": "Para 2", "unidades": 1, "precio": 30000}]', '{}', false),
  ('Matambre a la provenzal', '', 'Al plato', 17000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 17000}, {"nombre": "Para 2", "unidades": 1, "precio": 30000}]', '{}', false),
  ('Matambre al verdeo', '', 'Al plato', 17000, '',
   '{}', '{}', '[{"nombre": "Para 1", "unidades": 1, "precio": 17000}, {"nombre": "Para 2", "unidades": 1, "precio": 30000}]', '{}', false),
  ('Pizza común', '', 'Pizzas', 5000, 'img/demo/pizza.jpg',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 5000}, {"nombre": "Entera", "unidades": 1, "precio": 8500}]', '{}', false),
  ('Pizza provenzal', '', 'Pizzas', 5000, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 5000}, {"nombre": "Entera", "unidades": 1, "precio": 8500}]', '{}', false),
  ('Pizza especial', '', 'Pizzas', 6000, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 6000}, {"nombre": "Entera", "unidades": 1, "precio": 9500}]', '{}', false),
  ('Pizza especial con huevo duro', '', 'Pizzas', 6500, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 6500}, {"nombre": "Entera", "unidades": 1, "precio": 10500}]', '{}', false),
  ('Pizza napolitana', '', 'Pizzas', 6000, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 6000}, {"nombre": "Entera", "unidades": 1, "precio": 9500}]', '{}', false),
  ('Pizza fugazzeta', '', 'Pizzas', 6500, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 6500}, {"nombre": "Entera", "unidades": 1, "precio": 9500}]', '{}', false),
  ('Pizza rúcula', '', 'Pizzas', 6500, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 6500}, {"nombre": "Entera", "unidades": 1, "precio": 10000}]', '{}', false),
  ('Pizza calabresa', '', 'Pizzas', 9500, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 9500}, {"nombre": "Entera", "unidades": 1, "precio": 16500}]', '{}', false),
  ('Pizza anchoas', '', 'Pizzas', 9500, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 9500}, {"nombre": "Entera", "unidades": 1, "precio": 16500}]', '{}', false),
  ('Pizza ternera', '', 'Pizzas', 9500, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 9500}, {"nombre": "Entera", "unidades": 1, "precio": 16500}]', '{}', false),
  ('Pizza papa y huevo', '', 'Pizzas', 9500, '',
   '{}', '{}', '[{"nombre": "Media", "unidades": 1, "precio": 9500}, {"nombre": "Entera", "unidades": 1, "precio": 16500}]', '{}', false),
  ('Empanadas al horno', 'Elegí los gustos al pedir.', 'Empanadas', 1500, 'img/demo/empanadas.jpg',
   '{}', '{}', '[{"nombre": "Unidad", "unidades": 1, "precio": 1500}, {"nombre": "Media docena", "unidades": 6, "precio": 9000}, {"nombre": "Docena", "unidades": 12, "precio": 15000}]', '{"Carne","Pollo","Jamón y queso","Humita"}', false),
  ('Chocotorta', '200 g.', 'Postres', 4000, '',
   '{}', '{}', '[]', '{}', true),
  ('Postre de Oreo', '240 g.', 'Postres', 4500, '',
   '{}', '{}', '[]', '{}', true),
  ('Gaseosa 500 ml', '', 'Bebidas', 2000, 'img/demo/gaseosa.jpg',
   '{}', '{"Coca-Cola","Coca-Cola Zero","Sprite","Fanta"}', '[]', '{}', true),
  ('Agua 500 ml', '', 'Bebidas', 1500, 'img/demo/agua.jpg',
   '{}', '{"Sin gas","Con gas"}', '[]', '{}', true);

-- 3. Destacados: los que van arriba del menu con foto grande (ids separados por coma).
update config set valor = (
  select string_agg(id::text, ',' order by id) from productos
  where activo and nombre in ('Hamburguesa clásica', 'Sándwich de lomo', 'Empanadas al horno', 'Papas clásicas')
) where clave = 'destacados';
insert into config (clave, valor)
select 'destacados', string_agg(id::text, ',' order by id) from productos
where activo and nombre in ('Hamburguesa clásica', 'Sándwich de lomo', 'Empanadas al horno', 'Papas clásicas')
on conflict (clave) do nothing;

-- 4. Ingredientes, sabores de la gaseosa y fotos (lo mismo que db/cambios/11-mozos-y-opciones.sql).
-- Ingredientes que el cliente puede sacar (los que dice la carta). Se cambian en menu.html.
update productos set ingredientes = '{"salsa barbacoa","cheddar"}' where nombre = 'Promo 2 hamburguesas' and activo;
update productos set ingredientes = '{"cheddar","barbacoa","cebollita"}' where nombre = 'Promo 2 La Mantequita' and activo;
update productos set ingredientes = '{"cheddar","cebolla caramelizada","bacon","salsa barbacoa"}' where nombre = 'Promo 2 hamburguesas + gaseosa' and activo;
update productos set ingredientes = '{"lechuga","tomate","aderezo","queso blanco"}' where nombre = 'Hamburguesa clásica' and activo;
update productos set ingredientes = '{"cheddar"}' where nombre = 'Cheese burger' and activo;
update productos set ingredientes = '{"cheddar","panceta","salsa barbacoa","cebollita caramelizada"}' where nombre = 'Queso y panceta' and activo;
update productos set ingredientes = '{"cheddar","panceta","cebolla crispy","salsa Ohana"}' where nombre = 'Crispy' and activo;
update productos set ingredientes = '{"muzzarella","cebolla crispy","morrones asados","salsa de ajo"}' where nombre = 'Ahumada' and activo;
update productos set ingredientes = '{"queso tybo","jamón","huevo","lechuga","tomate","salsa criolla","aderezos"}' where nombre = 'Criolla' and activo;
update productos set ingredientes = '{"cheddar","lechuga","tomate","cebolla morada","pepinillos","salsa Ohana"}' where nombre = 'Big Ohana' and activo;
update productos set ingredientes = '{"cheddar","queso tybo","tomate","rúcula","mayonesa","cebolla grillada"}' where nombre = 'Ohana ruculenta' and activo;
update productos set ingredientes = '{"queso","huevo","bacon","barbacoa"}' where nombre = 'Americana triple' and activo;
update productos set ingredientes = '{"queso","pepinillo","bacon","salsa Ohana"}' where nombre = 'Ohana cuádruple' and activo;
update productos set ingredientes = '{"cebolla caramelizada","panceta","salsa barbacoa","cheddar"}' where nombre = 'Boom baño con cheddar' and activo;
update productos set ingredientes = '{"cheddar","panceta","ketchup"}' where nombre = 'Opción 5.0' and activo;
-- Promos con gaseosa: el cliente elige el sabor (se cambian en menu.html > Sabores).
update productos set sabores = '{"Coca-Cola","Coca-Cola Zero","Sprite","Fanta"}' where nombre = 'Promo 2 hamburguesas + gaseosa' and activo;
update productos set sabores = '{"Coca-Cola","Coca-Cola Zero","Sprite","Fanta"}' where nombre = 'Promo napolitana para 2 + gaseosa' and activo;
update productos set sabores = '{"Coca-Cola","Coca-Cola Zero","Sprite","Fanta"}' where nombre = 'Promo mexicano para 2 + gaseosa' and activo;
update productos set sabores = '{"Coca-Cola","Coca-Cola Zero","Sprite","Fanta"}' where nombre = 'Promo 2 milanesas + gaseosa' and activo;
-- Una foto para cada producto (de muestra: ver img/demo/LEEME.md). Se cambian en menu.html > Foto.
update productos set foto_url = 'img/demo/promo-2-hamburguesas.jpg' where nombre = 'Promo 2 hamburguesas' and activo;
update productos set foto_url = 'img/demo/hamburguesa.jpg' where nombre = 'Promo 2 La Mantequita' and activo;
update productos set foto_url = 'img/demo/promo-2-hamburguesas-gaseosa.jpg' where nombre = 'Promo 2 hamburguesas + gaseosa' and activo;
update productos set foto_url = 'img/demo/promo-napolitana-para-2-gaseosa.jpg' where nombre = 'Promo napolitana para 2 + gaseosa' and activo;
update productos set foto_url = 'img/demo/promo-mexicano-para-2-gaseosa.jpg' where nombre = 'Promo mexicano para 2 + gaseosa' and activo;
update productos set foto_url = 'img/demo/promo-2-milanesas-gaseosa.jpg' where nombre = 'Promo 2 milanesas + gaseosa' and activo;
update productos set foto_url = 'img/demo/hamburguesa.jpg' where nombre = 'Hamburguesa clásica' and activo;
update productos set foto_url = 'img/demo/cheese-burger.jpg' where nombre = 'Cheese burger' and activo;
update productos set foto_url = 'img/demo/queso-y-panceta.jpg' where nombre = 'Queso y panceta' and activo;
update productos set foto_url = 'img/demo/crispy.jpg' where nombre = 'Crispy' and activo;
update productos set foto_url = 'img/demo/ahumada.jpg' where nombre = 'Ahumada' and activo;
update productos set foto_url = 'img/demo/criolla.jpg' where nombre = 'Criolla' and activo;
update productos set foto_url = 'img/demo/promo-2-hamburguesas.jpg' where nombre = 'Big Ohana' and activo;
update productos set foto_url = 'img/demo/ohana-ruculenta.jpg' where nombre = 'Ohana ruculenta' and activo;
update productos set foto_url = 'img/demo/americana-triple.jpg' where nombre = 'Americana triple' and activo;
update productos set foto_url = 'img/demo/ohana-cuadruple.jpg' where nombre = 'Ohana cuádruple' and activo;
update productos set foto_url = 'img/demo/sandwich-de-molida.jpg' where nombre = 'Boom baño con cheddar' and activo;
update productos set foto_url = 'img/demo/opcion-5-0.jpg' where nombre = 'Opción 5.0' and activo;
update productos set foto_url = 'img/demo/sandwich-de-milanesa.jpg' where nombre = 'Sándwich de milanesa' and activo;
update productos set foto_url = 'img/demo/lomito.jpg' where nombre = 'Sándwich de lomo' and activo;
update productos set foto_url = 'img/demo/sandwich-de-matambre.jpg' where nombre = 'Sándwich de matambre' and activo;
update productos set foto_url = 'img/demo/sandwich-de-molida.jpg' where nombre = 'Sándwich de molida' and activo;
update productos set foto_url = 'img/demo/papas.jpg' where nombre = 'Papas clásicas' and activo;
update productos set foto_url = 'img/demo/papas.jpg' where nombre = 'Papas clásicas XL' and activo;
update productos set foto_url = 'img/demo/papas-gratinadas.jpg' where nombre = 'Papas gratinadas' and activo;
update productos set foto_url = 'img/demo/papas-a-caballo.jpg' where nombre = 'Papas a caballo' and activo;
update productos set foto_url = 'img/demo/papas-a-caballo.jpg' where nombre = 'Papas con jamón, queso y huevo' and activo;
update productos set foto_url = 'img/demo/papas.jpg' where nombre = 'Papas con cheddar, panceta y verdeo' and activo;
update productos set foto_url = 'img/demo/milanesa-comun.jpg' where nombre = 'Milanesa común' and activo;
update productos set foto_url = 'img/demo/milanesa-napolitana.jpg' where nombre = 'Milanesa napolitana' and activo;
update productos set foto_url = 'img/demo/promo-napolitana-para-2-gaseosa.jpg' where nombre = 'Milanesa napolitana con cheddar' and activo;
update productos set foto_url = 'img/demo/milanesa-fugazzeta.jpg' where nombre = 'Milanesa fugazzeta' and activo;
update productos set foto_url = 'img/demo/milanesa-provenzal.jpg' where nombre = 'Milanesa provenzal' and activo;
update productos set foto_url = 'img/demo/milanesa-calabresa.jpg' where nombre = 'Milanesa calabresa' and activo;
update productos set foto_url = 'img/demo/promo-mexicano-para-2-gaseosa.jpg' where nombre = 'Milanesa con rúcula' and activo;
update productos set foto_url = 'img/demo/milanesa-napolitana.jpg' where nombre = 'Napolitana de molida' and activo;
update productos set foto_url = 'img/demo/promo-2-milanesas-gaseosa.jpg' where nombre = 'Mexicano' and activo;
update productos set foto_url = 'img/demo/matambre-a-la-napolitana.jpg' where nombre = 'Matambre a la napolitana' and activo;
update productos set foto_url = 'img/demo/sandwich-de-matambre.jpg' where nombre = 'Matambre a la provenzal' and activo;
update productos set foto_url = 'img/demo/matambre-a-la-napolitana.jpg' where nombre = 'Matambre al verdeo' and activo;
update productos set foto_url = 'img/demo/pizza.jpg' where nombre = 'Pizza común' and activo;
update productos set foto_url = 'img/demo/pizza-provenzal.jpg' where nombre = 'Pizza provenzal' and activo;
update productos set foto_url = 'img/demo/pizza-especial.jpg' where nombre = 'Pizza especial' and activo;
update productos set foto_url = 'img/demo/pizza-especial-con-huevo-duro.jpg' where nombre = 'Pizza especial con huevo duro' and activo;
update productos set foto_url = 'img/demo/pizza-napolitana.jpg' where nombre = 'Pizza napolitana' and activo;
update productos set foto_url = 'img/demo/pizza-fugazzeta.jpg' where nombre = 'Pizza fugazzeta' and activo;
update productos set foto_url = 'img/demo/pizza-rucula.jpg' where nombre = 'Pizza rúcula' and activo;
update productos set foto_url = 'img/demo/pizza-calabresa.jpg' where nombre = 'Pizza calabresa' and activo;
update productos set foto_url = 'img/demo/pizza-anchoas.jpg' where nombre = 'Pizza anchoas' and activo;
update productos set foto_url = 'img/demo/pizza-ternera.jpg' where nombre = 'Pizza ternera' and activo;
update productos set foto_url = 'img/demo/pizza-papa-y-huevo.jpg' where nombre = 'Pizza papa y huevo' and activo;
update productos set foto_url = 'img/demo/empanadas.jpg' where nombre = 'Empanadas al horno' and activo;
update productos set foto_url = 'img/demo/chocotorta.jpg' where nombre = 'Chocotorta' and activo;
update productos set foto_url = 'img/demo/postre-de-oreo.jpg' where nombre = 'Postre de Oreo' and activo;
update productos set foto_url = 'img/demo/gaseosa.jpg' where nombre = 'Gaseosa 500 ml' and activo;
update productos set foto_url = 'img/demo/agua.jpg' where nombre = 'Agua 500 ml' and activo;

commit;
