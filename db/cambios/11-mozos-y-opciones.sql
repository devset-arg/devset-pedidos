-- 11. Lo que llevan los mozos aparte, ingredientes para sacar, sabor de la gaseosa en las promos y fotos
-- Pegar completo en Supabase > SQL Editor > Run (despues de la 10 y de db/catalogo-las-talitas.sql).
-- Se puede correr de nuevo sin problema.
--
-- 1) pedidos.mozos_entregado: en un pedido cobrado que tiene comida y tambien bebidas o postres,
--    la caja muestra las bebidas y postres aparte, en "Listos", con el boton "Ya lo llevaron".
-- 2) La carta de Las Talitas: ingredientes que se pueden sacar, sabor de la gaseosa de las promos
--    y una foto de muestra para cada producto. Solo toca los productos con esos nombres.

alter table pedidos add column if not exists mozos_entregado boolean not null default false;
grant update (mozos_entregado) on pedidos to authenticated;

begin;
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
