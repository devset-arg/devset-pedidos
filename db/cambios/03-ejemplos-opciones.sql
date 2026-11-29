-- SOLO para la base de prueba: carga opciones de ejemplo en los productos de datos-prueba.sql.
-- No correr en la base de un local real.

update productos set categoria = 'Hamburguesas', aderezos = '{"Mayonesa","Ketchup","Mostaza","Barbacoa"}'
where nombre = 'Hamburguesa clasica';

update productos set categoria = 'Lomitos', aderezos = '{"Mayonesa","Ketchup","Mostaza","Chimichurri"}'
where nombre = 'Lomito completo';

update productos set nombre = 'Empanadas', descripcion = 'Al horno', categoria = 'Empanadas',
  presentaciones = '[{"nombre":"Unidad","unidades":1,"precio":1200},{"nombre":"Media docena","unidades":6,"precio":6500},{"nombre":"Docena","unidades":12,"precio":12000}]',
  rellenos = '{"Carne","Pollo","Jamon y queso","Humita"}'
where nombre = 'Empanada de carne';

update productos set categoria = 'Pizzas', aderezos = '{"Aji picante","Oregano extra"}'
where nombre = 'Pizza muzzarella';

update productos set categoria = 'Acompañamientos', aderezos = '{"Mayonesa","Ketchup","Salsa alioli"}'
where nombre = 'Papas fritas';

update productos set categoria = 'Bebidas', descripcion = '', sabores = '{"Coca-Cola","Coca-Cola Zero","Sprite","Fanta"}'
where nombre = 'Gaseosa 500 ml';

insert into productos (nombre, categoria, precio, sabores)
values ('Agua 500 ml', 'Bebidas', 1500, '{"Sin gas","Con gas"}');
