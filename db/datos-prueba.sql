-- Datos de ejemplo para probar. Correr despues de schema.sql.
-- Para el local real: borrar esto y cargar su menu desde Table Editor.
-- Precios de ejemplo inventados, no son del local.

insert into mesas (nombre) values ('Mesa 1'), ('Mesa 2'), ('Mesa 3');

insert into productos (nombre, descripcion, categoria, precio, ingredientes, extras, aderezos, sabores, presentaciones, rellenos) values
  ('Hamburguesa clasica', 'Carne, lechuga, tomate y cebolla', 'Hamburguesas', 6500,
     '{"lechuga","tomate","cebolla"}',
     '[{"nombre":"Queso","precio":800},{"nombre":"Huevo","precio":600},{"nombre":"Panceta","precio":1000}]',
     '{"Mayonesa","Ketchup","Mostaza","Barbacoa"}', '{}', '[]', '{}'),
  ('Lomito completo', 'Lomo, jamon, queso, huevo, lechuga y tomate', 'Lomitos', 9500,
     '{"jamon","queso","huevo","lechuga","tomate"}',
     '[{"nombre":"Papas","precio":1500}]',
     '{"Mayonesa","Ketchup","Mostaza","Chimichurri"}', '{}', '[]', '{}'),
  ('Empanadas', 'Al horno', 'Empanadas', 1200, '{}', '[]', '{}', '{}',
     '[{"nombre":"Unidad","unidades":1,"precio":1200},{"nombre":"Media docena","unidades":6,"precio":6500},{"nombre":"Docena","unidades":12,"precio":12000}]',
     '{"Carne","Pollo","Jamon y queso","Humita"}'),
  ('Pizza muzzarella', 'Salsa, muzzarella y aceitunas', 'Pizzas', 8000,
     '{"aceitunas"}',
     '[{"nombre":"Jamon","precio":1200},{"nombre":"Morron","precio":800}]',
     '{"Aji picante","Oregano extra"}', '{}', '[]', '{}'),
  ('Papas fritas', 'Porcion grande', 'Acompañamientos', 4000, '{}',
     '[{"nombre":"Cheddar","precio":1000}]',
     '{"Mayonesa","Ketchup","Salsa alioli"}', '{}', '[]', '{}'),
  ('Gaseosa 500 ml', '', 'Bebidas', 2000, '{}', '[]', '{}',
     '{"Coca-Cola","Coca-Cola Zero","Sprite","Fanta"}', '[]', '{}'),
  ('Agua 500 ml', '', 'Bebidas', 1500, '{}', '[]', '{}',
     '{"Sin gas","Con gas"}', '[]', '{}');
