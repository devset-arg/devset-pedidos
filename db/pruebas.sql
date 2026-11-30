-- Pruebas de la base. Se pueden correr en Supabase > SQL Editor sin miedo:
-- todo pasa dentro de una transaccion que se deshace al final (rollback).
-- Si una prueba falla, se corta con un error que empieza con "FALLO".
-- Si todo sale bien, el ultimo mensaje es "TODAS LAS PRUEBAS OK".

begin;

-- Ayuda: corre un SQL que TIENE que fallar con el mensaje (o codigo de error) esperado.
-- 42501 = permiso denegado (igual en cualquier idioma).
create function pg_temp.debe_fallar(p_sql text, p_esperado text) returns void
language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FALLO: se esperaba el error "%" y no hubo error', p_esperado;
exception when others then
  if sqlerrm like 'FALLO:%' then raise; end if;
  if sqlstate <> p_esperado and position(p_esperado in sqlerrm) = 0 then
    raise exception 'FALLO: se esperaba "%" pero salio "%"', p_esperado, sqlerrm;
  end if;
  raise notice 'OK: rechaza -> %', p_esperado;
end $$;

-- Datos propios de la prueba (no depende de datos-prueba.sql).
insert into mesas (nombre, codigo) values
  ('Prueba A', 'prueba-a'), ('Prueba B', 'prueba-b'), ('Prueba C', 'prueba-c'), ('Prueba D', 'prueba-d'),
  ('Prueba E', 'prueba-e');
insert into productos (id, nombre, precio, ingredientes, extras, aderezos, sabores, presentaciones, rellenos, activo) values
  (9001, 'Hamburguesa prueba', 6500, '{"lechuga","cebolla"}', '[{"nombre":"Queso","precio":800}]',
     '{"Mayonesa","Ketchup"}', '{}', '[]', '{}', true),
  (9002, 'Producto apagado', 1000, '{}', '[]', '{}', '{}', '[]', '{}', false),
  (9003, 'Empanadas prueba', 1200, '{}', '[]', '{}', '{}',
     '[{"nombre":"Unidad","unidades":1,"precio":1200},{"nombre":"Docena","unidades":12,"precio":12000}]',
     '{"Carne","Pollo"}', true),
  (9004, 'Gaseosa prueba', 2000, '{}', '[]', '{}', '{"Coca-Cola","Sprite"}', '[]', '{}', true);

-- 1. El total lo calcula la base, aunque el navegador mande precios falsos.
do $$
declare v_numero int; v_pedido pedidos;
begin
  v_numero := crear_pedido('prueba-a',
    '[{"producto_id":9001,"cantidad":2,"quitar":["cebolla"],"extras":["Queso"],"precio":1,"total":1}]',
    'efectivo');
  select * into v_pedido from pedidos where numero = v_numero;
  -- (6500 + 800 de queso) x 2 = 14600
  assert v_pedido.total = 14600, 'FALLO: total esperado 14600, salio ' || v_pedido.total;
  assert v_pedido.estado = 'nuevo', 'FALLO: el pedido tiene que arrancar en nuevo';
  assert v_pedido.items->0->>'nombre' = 'Hamburguesa prueba', 'FALLO: falta la copia del nombre';
  assert v_pedido.items->0->'quitar' = '["cebolla"]', 'FALLO: no guardo lo quitado';
  raise notice 'OK: total calculado por la base = 14600';
end $$;

-- 2. Validaciones de entrada.
select pg_temp.debe_fallar($$ select crear_pedido('no-existe', '[{"producto_id":9001,"cantidad":1}]', 'efectivo') $$, 'Mesa inexistente');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9002,"cantidad":1}]', 'efectivo') $$, 'no disponible');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":0}]', 'efectivo') $$, 'Cantidad invalida');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1,"quitar":["pan"]}]', 'efectivo') $$, 'Ingrediente invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1,"extras":["Caviar"]}]', 'efectivo') $$, 'Extra invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[]', 'efectivo') $$, 'entre 1 y 30');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1}]', 'bitcoin') $$, 'Metodo de pago invalido');

-- 2b. Opciones: aderezos, sabores, presentaciones y rellenos.
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1,"aderezos":["Caviar"]}]', 'efectivo') $$, 'Aderezo invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9004,"cantidad":1}]', 'efectivo') $$, 'Elegi un sabor');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9004,"cantidad":1,"sabor":"Fernet"}]', 'efectivo') $$, 'Elegi un sabor');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1,"sabor":"Sprite"}]', 'efectivo') $$, 'Sabor invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9003,"cantidad":1,"rellenos":{"Carne":1}}]', 'efectivo') $$, 'presentacion valida');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1,"presentacion":"Docena"}]', 'efectivo') $$, 'Presentacion invalida');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":6,"Pollo":5}}]', 'efectivo') $$, 'tienen que sumar 12');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":6,"Atun":6}}]', 'efectivo') $$, 'Relleno invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":-2,"Pollo":14}}]', 'efectivo') $$, 'Relleno invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9003,"cantidad":1,"presentacion":"Unidad"}]', 'efectivo') $$, 'Relleno invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1,"rellenos":{"Carne":1}}]', 'efectivo') $$, 'Relleno invalido');

do $$
declare v_numero int; v_pedido pedidos;
begin
  -- 2 docenas (cada una con su reparto) + 1 unidad + 2 gaseosas + 1 hamburguesa con aderezos gratis
  v_numero := crear_pedido('prueba-e', '[
    {"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":8,"Pollo":4}},
    {"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":12,"Pollo":0}},
    {"producto_id":9003,"cantidad":1,"presentacion":"Unidad","rellenos":{"Pollo":1}},
    {"producto_id":9004,"cantidad":2,"sabor":"Sprite"},
    {"producto_id":9001,"cantidad":1,"aderezos":["Mayonesa","Ketchup"]}
  ]', 'transferencia');
  select * into v_pedido from pedidos where numero = v_numero;
  -- 12000 + 12000 + 1200 + 2000 x 2 + 6500 = 35700 (la docena no cuesta 12 x 1200)
  assert v_pedido.total = 35700, 'FALLO: total esperado 35700, salio ' || v_pedido.total;
  assert v_pedido.items->0->>'presentacion' = 'Docena', 'FALLO: no guardo la presentacion';
  assert v_pedido.items->1->'rellenos' = '{"Carne":12}', 'FALLO: no saco los rellenos en 0';
  assert v_pedido.items->3->>'sabor' = 'Sprite', 'FALLO: no guardo el sabor';
  assert v_pedido.items->4->'aderezos' = '["Mayonesa","Ketchup"]', 'FALLO: no guardo los aderezos';
  raise notice 'OK: docenas, rellenos, sabores y aderezos = 35700';
end $$;

-- 3. Un pedido abierto por mesa: la mesa A ya tiene uno.
select pg_temp.debe_fallar($$ select crear_pedido('prueba-a', '[{"producto_id":9001,"cantidad":1}]', 'efectivo') $$, 'ya tiene un pedido');

-- 4. Un pedido sin pagar de hace 31 minutos vence y no bloquea la mesa.
do $$
declare v_viejo int; v_nuevo int;
begin
  insert into pedidos (mesa_id, items, total, metodo_pago, creado)
  values ((select id from mesas where codigo = 'prueba-c'), '[]', 0, 'efectivo', now() - interval '31 minutes')
  returning numero into v_viejo;

  v_nuevo := crear_pedido('prueba-c', '[{"producto_id":9001,"cantidad":1}]', 'transferencia');
  assert (select estado from pedidos where numero = v_viejo) = 'vencido', 'FALLO: el pedido viejo no vencio';
  assert v_nuevo is not null, 'FALLO: no dejo pedir en la mesa con pedido vencido';
  raise notice 'OK: pedido sin pagar de 31 min queda vencido';
end $$;

-- 5. Permisos de un visitante (anon).
set local role anon;
do $$
begin
  assert not exists (select 1 from productos where id = 9002), 'FALLO: un visitante ve productos apagados';
  assert exists (select 1 from productos where id = 9001), 'FALLO: un visitante no ve el menu';
  assert (select count(*) from config) > 0, 'FALLO: un visitante no puede leer el alias';
  raise notice 'OK: visitante ve el menu y la config';
end $$;
select pg_temp.debe_fallar($$ select * from pedidos $$, '42501');
select pg_temp.debe_fallar($$ select * from mesas $$, '42501');
select pg_temp.debe_fallar($$ insert into pedidos (mesa_id, items, total, metodo_pago) values (1, '[]', 0, 'efectivo') $$, '42501');
select pg_temp.debe_fallar($$ update pedidos set estado = 'pagado' $$, '42501');
select pg_temp.debe_fallar($$ select vencer_pedidos() $$, '42501');
do $$
begin
  assert crear_pedido('prueba-d', '[{"producto_id":9001,"cantidad":1}]', 'efectivo') is not null,
    'FALLO: un visitante no puede crear pedidos';
  raise notice 'OK: visitante puede crear su pedido';
end $$;
reset role;

-- 6. Permisos de la cajera (authenticated): cambia el estado, no el total.
set local role authenticated;
do $$
begin
  update pedidos set estado = 'pagado' where mesa_id = (select id from mesas where codigo = 'prueba-a');
  assert found, 'FALLO: la cajera no pudo marcar pagado';
  raise notice 'OK: cajera cambia el estado';
end $$;
select pg_temp.debe_fallar($$ update pedidos set total = 1 $$, '42501');
reset role;

-- 7. Rotar los codigos de los QR: solo la cajera.
set local role anon;
select pg_temp.debe_fallar($$ select rotar_codigos() $$, '42501');
reset role;
set local role authenticated;
select rotar_codigos();
reset role;
do $$
begin
  assert (select codigo from mesas where nombre = 'Prueba A') <> 'prueba-a', 'FALLO: el codigo no cambio';
  assert (select count(distinct codigo) from mesas) = (select count(*) from mesas), 'FALLO: codigos repetidos';
  raise notice 'OK: la cajera rota los codigos, el visitante no';
end $$;

-- 8. Sin stock: la cajera lo marca, el visitante no; la base rechaza el pedido.
insert into mesas (nombre, codigo) values ('Prueba F', 'prueba-f');
set local role anon;
select pg_temp.debe_fallar($$ update productos set sin_stock = true where id = 9001 $$, '42501');
reset role;
set local role authenticated;
update productos set sin_stock = true where id = 9001;
select pg_temp.debe_fallar($$ update productos set precio = 1 where id = 9001 $$, '42501');
reset role;
select pg_temp.debe_fallar($$ select crear_pedido('prueba-f', '[{"producto_id":9001,"cantidad":1}]', 'efectivo') $$, 'Sin stock');
do $$
begin
  assert (select precio from productos where id = 9001) = 6500, 'FALLO: la cajera cambio el precio';
  raise notice 'OK: sin stock lo marca la cajera y la base rechaza el pedido';
end $$;

-- Supabase no muestra los NOTICE, solo el ultimo resultado: por eso esta fila.
select 'TODAS LAS PRUEBAS OK' as resultado;

rollback;
