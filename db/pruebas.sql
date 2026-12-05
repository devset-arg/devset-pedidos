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
-- Ya hecho (postre): no pasa por cocina.
insert into productos (id, nombre, precio, listo_para_entregar) values (9005, 'Postre prueba', 4000, true);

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
-- Docena: de a media docena (2 gustos por docena).
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":8,"Pollo":4}}]', 'efectivo') $$, 'van de a 6');
-- Los rellenos se reparten entre todo lo pedido: 2 docenas = 24, no 12.
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9003,"cantidad":2,"presentacion":"Docena","rellenos":{"Carne":6,"Pollo":6}}]', 'efectivo') $$, 'tienen que sumar 24');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1,"rellenos":{"Carne":1}}]', 'efectivo') $$, 'Relleno invalido');

do $$
declare v_numero int; v_pedido pedidos;
begin
  -- 2 docenas (cada una con su reparto) + 3 unidades + 2 gaseosas + 1 hamburguesa con aderezos gratis
  v_numero := crear_pedido('prueba-e', '[
    {"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":6,"Pollo":6}},
    {"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":12,"Pollo":0}},
    {"producto_id":9003,"cantidad":3,"presentacion":"Unidad","rellenos":{"Pollo":2,"Carne":1}},
    {"producto_id":9004,"cantidad":2,"sabor":"Sprite"},
    {"producto_id":9001,"cantidad":1,"aderezos":["Mayonesa","Ketchup"]}
  ]', 'transferencia');
  select * into v_pedido from pedidos where numero = v_numero;
  -- 12000 + 12000 + 1200 x 3 + 2000 x 2 + 6500 = 38100 (la docena no cuesta 12 x 1200)
  assert v_pedido.total = 38100, 'FALLO: total esperado 38100, salio ' || v_pedido.total;
  assert v_pedido.items->0->>'presentacion' = 'Docena', 'FALLO: no guardo la presentacion';
  assert v_pedido.items->1->'rellenos' = '{"Carne":12}', 'FALLO: no saco los rellenos en 0';
  assert v_pedido.items->3->>'sabor' = 'Sprite', 'FALLO: no guardo el sabor';
  assert v_pedido.items->4->'aderezos' = '["Mayonesa","Ketchup"]', 'FALLO: no guardo los aderezos';
  raise notice 'OK: docenas, rellenos, sabores y aderezos = 38100';
end $$;

-- 3. Un pedido abierto por mesa: la mesa A ya tiene uno. Lo ya hecho queda marcado "sin_cocina".
select pg_temp.debe_fallar($$ select crear_pedido('prueba-a', '[{"producto_id":9005,"cantidad":1}]', 'efectivo') $$, 'ya tiene un pedido');
do $$
declare v_numero int; v_pedido pedidos;
begin
  v_numero := crear_pedido('prueba-b', '[{"producto_id":9001,"cantidad":1},{"producto_id":9005,"cantidad":1}]', 'efectivo');
  select * into v_pedido from pedidos where numero = v_numero;
  assert not (v_pedido.items->0->>'sin_cocina')::boolean, 'FALLO: la hamburguesa quedo sin_cocina';
  assert (v_pedido.items->1->>'sin_cocina')::boolean, 'FALLO: el postre no quedo marcado sin_cocina';
  raise notice 'OK: el postre queda marcado para que lo lleven los mozos';
end $$;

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
  update pedidos set mozos_entregado = true where mesa_id = (select id from mesas where codigo = 'prueba-a');
  assert found, 'FALLO: la cajera no pudo marcar que los mozos ya llevaron lo suyo';
  raise notice 'OK: cajera cambia el estado y marca lo de los mozos';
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

-- 8b. Opciones sin stock: lo elegido se rechaza; el ingrediente que falta se saca solo.
set local role anon;
select pg_temp.debe_fallar($$ update productos set opciones_sin_stock = '{"Queso"}' where id = 9001 $$, '42501');
reset role;
set local role authenticated;
update productos set sin_stock = false, opciones_sin_stock = '{"lechuga","Queso"}' where id = 9001;
update productos set opciones_sin_stock = '{"Pollo"}' where id = 9003;
reset role;
select pg_temp.debe_fallar($$ select crear_pedido('prueba-f', '[{"producto_id":9001,"cantidad":1,"extras":["Queso"]}]', 'efectivo') $$, 'Sin stock: Queso');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-f', '[{"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":6,"Pollo":6}}]', 'efectivo') $$, 'Sin stock: Pollo');
do $$
declare v_numero int; v_pedido pedidos;
begin
  v_numero := crear_pedido('prueba-f', '[
    {"producto_id":9001,"cantidad":1,"quitar":["cebolla"]},
    {"producto_id":9003,"cantidad":1,"presentacion":"Docena","rellenos":{"Carne":12}}
  ]', 'efectivo');
  select * into v_pedido from pedidos where numero = v_numero;
  assert v_pedido.items->0->'quitar' = '["cebolla","lechuga"]', 'FALLO: no saco la lechuga sin stock: ' || (v_pedido.items->0->'quitar')::text;
  raise notice 'OK: opciones sin stock';
end $$;

-- 9. Pedidos por link (mesa "para llevar"): datos del cliente, varios a la vez, envio.
insert into mesas (nombre, codigo, para_llevar) values ('Prueba llevar', 'prueba-llevar', true);
update config set valor = '1500' where clave = 'costo_envio';
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo') $$, 'retiro o envio');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo', 'retiro', ' ', '3815551234') $$, 'tu nombre');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo', 'retiro', 'Juan', '123') $$, 'Telefono invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'transferencia', 'envio', 'Juan', '3815551234') $$, 'direccion');
do $$
declare v_retiro int; v_otro int; v_envio int; v_mesa int; p pedidos;
begin
  v_retiro := crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo', 'retiro', ' Juan ', '381 555-1234');
  v_otro := crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo', 'retiro', 'Ana', '3815550000');
  v_envio := crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":2,"sabor":"Sprite"}]', 'transferencia', 'envio', 'Ana', '3815550000', 'San Martin 123');
  select * into p from pedidos where numero = v_retiro;
  assert p.entrega = 'retiro' and p.cliente = 'Juan' and p.telefono = '3815551234' and p.direccion is null,
    'FALLO: datos del retiro mal guardados';
  assert v_otro is not null, 'FALLO: "para llevar" no acepta varios pedidos a la vez';
  select * into p from pedidos where numero = v_envio;
  -- 2 gaseosas x 2000 + 1500 de envio = 5500
  assert p.total = 5500 and p.costo_envio = 1500 and p.direccion = 'San Martin 123', 'FALLO: envio mal calculado: ' || p.total;
  -- En una mesa normal los datos del cliente se ignoran.
  insert into mesas (nombre, codigo) values ('Prueba G', 'prueba-g');
  v_mesa := crear_pedido('prueba-g', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo', 'envio', 'Juan', '3815551234', 'Calle 1');
  select * into p from pedidos where numero = v_mesa;
  assert p.entrega = 'mesa' and p.cliente is null and p.costo_envio = 0 and p.total = 2000, 'FALLO: mesa normal guardo datos de envio';
  raise notice 'OK: pedidos por link con retiro y envio';
end $$;

-- 9b. Envio en efectivo: lo cobra el cadete, asi que el pedido va directo a cocina.
do $$
declare v_envio int; v_retiro int;
begin
  v_envio := crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo', 'envio', 'Ana', '3815550000', 'San Martin 123');
  v_retiro := crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Sprite"}]', 'efectivo', 'retiro', 'Ana', '3815550000');
  assert (select estado from pedidos where numero = v_envio) = 'pagado', 'FALLO: envio en efectivo no fue a cocina';
  assert (select estado from pedidos where numero = v_retiro) = 'nuevo', 'FALLO: retiro en efectivo no espera el pago';
  raise notice 'OK: envio en efectivo va directo a cocina';
end $$;

-- 9c. Envio en efectivo de algo ya hecho (un postre): no pasa por cocina, va directo a Listos.
do $$
declare v_envio int;
begin
  v_envio := crear_pedido('prueba-llevar', '[{"producto_id":9005,"cantidad":2}]', 'efectivo', 'envio', 'Ana', '3815550000', 'San Martin 123');
  assert (select estado from pedidos where numero = v_envio) = 'listo', 'FALLO: el postre por envio fue a cocina';
  raise notice 'OK: lo ya hecho por envio va directo a Listos';
end $$;

-- 10. El cliente ve el estado de su pedido (solo con el codigo de su mesa).
set local role anon;
do $$
declare v_numero int;
begin
  v_numero := crear_pedido('prueba-llevar', '[{"producto_id":9004,"cantidad":1,"sabor":"Coca-Cola"}]', 'efectivo', 'retiro', 'Lu', '3815559999');
  assert estado_pedido('prueba-llevar', v_numero) = 'nuevo', 'FALLO: el cliente no ve su estado';
  assert estado_pedido('prueba-g', v_numero) is null, 'FALLO: se ve el estado con otro codigo';
  assert es_para_llevar('prueba-llevar') and not es_para_llevar('prueba-g') and es_para_llevar('no-existe') is null,
    'FALLO: es_para_llevar';
  raise notice 'OK: estado del pedido para el cliente';
end $$;
reset role;

-- 11. Menu: lo cambia solo el dueno. La cajera solo el stock.
set local role authenticated;
select pg_temp.debe_fallar($$ insert into productos (nombre, precio) values ('Pirata', 1) $$, '42501');
select pg_temp.debe_fallar($$ update productos set activo = false where id = 9004 $$, '42501');
set local request.jwt.claims = '{"app_metadata":{"rol":"dueno"}}';
do $$
begin
  update productos set precio = 2500, nombre = 'Gaseosa grande' where id = 9004;
  insert into productos (nombre, precio, categoria) values ('Flan', 3000, 'Postres');
  assert (select precio from productos where id = 9004) = 2500, 'FALLO: el dueno no pudo cambiar el precio';
  assert exists (select 1 from productos where id = 9002), 'FALLO: el personal no ve los productos ocultos';
  raise notice 'OK: el dueno cambia el menu';
end $$;
reset request.jwt.claims;
reset role;
set local role anon;
select pg_temp.debe_fallar($$ insert into productos (nombre, precio) values ('Pirata', 1) $$, '42501');
reset role;
set local role authenticated;
select rotar_codigos();
reset role;
do $$
begin
  assert (select codigo from mesas where nombre = 'Prueba llevar') = 'prueba-llevar', 'FALLO: roto el link de para llevar';
  raise notice 'OK: rotar no cambia el link de para llevar';
end $$;

-- 12. Promo de 2 hamburguesas: lo que se saca va por cada una (db/cambios/12).
insert into productos (id, nombre, precio, ingredientes, piezas) values (9006, 'Promo prueba', 16000, '{"cheddar","bacon"}', 2);
do $$
declare v_numero int;
begin
  v_numero := crear_pedido('prueba-llevar', '[{"producto_id":9006,"cantidad":1,"quitar_piezas":[["cheddar"],[]]}]',
                           'efectivo', 'retiro', 'Lu', '3815559999');
  assert (select items->0->'quitar_piezas' from pedidos where numero = v_numero) = '[["cheddar"],[]]'::jsonb,
    'FALLO: no guardo lo que lleva cada hamburguesa';
  raise notice 'OK: promo con opciones por hamburguesa';
end $$;
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9006,"cantidad":1,"quitar_piezas":[[],[],[]]}]', 'efectivo', 'retiro', 'Lu', '3815559999') $$, 'Ingrediente invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9006,"cantidad":1,"quitar_piezas":[["pepino"],[]]}]', 'efectivo', 'retiro', 'Lu', '3815559999') $$, 'Ingrediente invalido');
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9001,"cantidad":1,"quitar_piezas":[[],[]]}]', 'efectivo', 'retiro', 'Lu', '3815559999') $$, 'Ingrediente invalido');

-- 13. Paginas por usuario: las elige solo el dueno.
set local role authenticated;
set local request.jwt.claims = '{"email":"caja@prueba.com"}';
do $$
begin
  assert mis_paginas() = array['pedidos','cocina','stock','menu','ventas','qr'], 'FALLO: sin permisos deberia ver todo menos usuarios';
  raise notice 'OK: una cuenta sin permisos ve todo menos usuarios';
end $$;
select pg_temp.debe_fallar($$ insert into permisos (email, paginas) values ('caja@prueba.com', '{pedidos,ventas}') $$, '42501');
set local request.jwt.claims = '{"email":"duenio@prueba.com","app_metadata":{"rol":"dueno"}}';
insert into permisos (email, paginas) values ('caja@prueba.com', '{pedidos,stock}');
set local request.jwt.claims = '{"email":"Caja@Prueba.com"}';
do $$
begin
  assert mis_paginas() = array['pedidos','stock'], 'FALLO: la caja no ve solo sus paginas';
  raise notice 'OK: cada cuenta ve sus paginas';
end $$;
reset request.jwt.claims;
reset role;

-- 14. Candado por pagina (db/cambios/13): la base rechaza lo que no le toca a cada cuenta.
set local role authenticated;
set local request.jwt.claims = '{"email":"duenio@prueba.com","app_metadata":{"rol":"dueno"}}';
insert into permisos (email, paginas) values ('cocina@prueba.com', '{cocina}');
set local request.jwt.claims = '{"email":"cocina@prueba.com"}';
do $$
declare v_filas int;
begin
  assert not exists (select 1 from pedidos where estado <> 'pagado'), 'FALLO: la cocina ve pedidos que no prepara';
  assert exists (select 1 from pedidos where estado = 'pagado'), 'FALLO: la cocina no ve lo que tiene que preparar';
  update pedidos set estado = 'cancelado' where estado = 'pagado';
  get diagnostics v_filas = row_count;
  assert v_filas = 0, 'FALLO: la cocina pudo cancelar';
  update productos set sin_stock = true where id = 9001;
  get diagnostics v_filas = row_count;
  assert v_filas = 0, 'FALLO: la cocina pudo cambiar el stock';
  update pedidos set estado = 'listo' where estado = 'pagado';
  get diagnostics v_filas = row_count;
  assert v_filas > 0, 'FALLO: la cocina no pudo marcar listo';
  raise notice 'OK: la cocina solo ve y marca lo que prepara';
end $$;
select pg_temp.debe_fallar($$ select rotar_codigos() $$, '42501');
set local request.jwt.claims = '{"email":"caja@prueba.com"}';
do $$
begin
  assert exists (select 1 from pedidos where estado <> 'pagado'), 'FALLO: la caja no ve todos los pedidos';
  raise notice 'OK: la caja ve todos los pedidos';
end $$;
select pg_temp.debe_fallar($$ select rotar_codigos() $$, '42501');
reset request.jwt.claims;
reset role;

-- 15. Pagina principal (db/cambios/14): donde se vende cada producto y lo que cambia el dueno.
insert into productos (id, nombre, precio, en_mesa, en_link) values (9007, 'Solo en el local', 1000, true, false);
select pg_temp.debe_fallar($$ select crear_pedido('prueba-llevar', '[{"producto_id":9007,"cantidad":1}]', 'efectivo', 'retiro', 'Lu', '3815559999') $$, 'no disponible');
set local role authenticated;
set local request.jwt.claims = '{"email":"caja@prueba.com"}';
do $$
declare v_filas int;
begin
  update config set valor = '1,2' where clave = 'destacados';
  get diagnostics v_filas = row_count;
  assert v_filas = 0, 'FALLO: la caja pudo cambiar los recomendados';
end $$;
set local request.jwt.claims = '{"email":"duenio@prueba.com","app_metadata":{"rol":"dueno"}}';
do $$
declare v_filas int;
begin
  update config set valor = '["Postres"]' where clave = 'orden_categorias';
  get diagnostics v_filas = row_count;
  assert v_filas = 1, 'FALLO: el dueno no pudo ordenar las categorias';
  update productos set orden = 5, en_mesa = false where id = 9007;
  raise notice 'OK: el dueno arma la pagina principal';
end $$;
reset request.jwt.claims;
reset role;

-- Supabase no muestra los NOTICE, solo el ultimo resultado: por eso esta fila.
select 'TODAS LAS PRUEBAS OK' as resultado;

rollback;
