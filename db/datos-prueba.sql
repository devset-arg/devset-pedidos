-- Datos de ejemplo para probar. Correr despues de schema.sql.
-- Para el local real: borrar esto y cargar su menu desde Table Editor.

insert into mesas (nombre) values ('Mesa 1'), ('Mesa 2'), ('Mesa 3');

insert into productos (nombre, descripcion, precio, ingredientes, extras) values
  ('Hamburguesa clasica', 'Carne, lechuga, tomate y cebolla', 6500,
     '{"lechuga","tomate","cebolla"}',
     '[{"nombre":"Queso","precio":800},{"nombre":"Huevo","precio":600},{"nombre":"Panceta","precio":1000}]'),
  ('Lomito completo', 'Lomo, jamon, queso, huevo, lechuga y tomate', 9500,
     '{"jamon","queso","huevo","lechuga","tomate"}',
     '[{"nombre":"Papas","precio":1500}]'),
  ('Empanada de carne', 'Cortada a cuchillo', 1200, '{}', '[]'),
  ('Pizza muzzarella', 'Salsa, muzzarella y aceitunas', 8000,
     '{"aceitunas"}',
     '[{"nombre":"Jamon","precio":1200},{"nombre":"Morron","precio":800}]'),
  ('Papas fritas', 'Porcion grande', 4000, '{}',
     '[{"nombre":"Cheddar","precio":1000}]'),
  ('Gaseosa 500 ml', 'Consultar sabores en caja', 2000, '{}', '[]');
-- Precios de ejemplo inventados, no son del local.
