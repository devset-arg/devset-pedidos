-- dev/SET - Sistema de pedidos por QR de mesa
-- Pegar completo en Supabase > SQL Editor > Run (una sola vez, en un proyecto nuevo).

-- 1. CONFIGURACION -------------------------------------------------------
-- Valores que el local puede cambiar sin tocar codigo.
-- No guardar secretos aca: cualquier visitante puede leer esta tabla.
create table config (
  clave text primary key,
  valor text not null
);

insert into config (clave, valor) values
  ('nombre_local', 'Local de prueba'),
  ('alias_transferencia', 'alias.de.prueba'),
  ('minutos_vencimiento', '30'),
  ('costo_envio', '0'),     -- se suma al total de los envios
  ('whatsapp_local', ''),   -- celular del local para recibir comprobantes, ej. 5493815551234
  ('zonas_envio', ''),      -- hasta donde llega el envio, separado por coma, ej. 'Yerba Buena, San Miguel de Tucuman'
  ('destacados', ''),       -- id de los "Recomendados" de arriba del menu, separados por coma (los elige el dueno en menu.html)
  ('orden_categorias', '[]'); -- orden de las categorias en el menu, en JSON: ["Promos","Hamburguesas"] (menu.html)

-- 2. MESAS ---------------------------------------------------------------
-- El codigo va dentro del QR. Es aleatorio para que no se pueda adivinar otra mesa.
create table mesas (
  id serial primary key,
  nombre text not null unique,
  codigo text not null unique default left(md5(gen_random_uuid()::text), 10),
  -- true: mesa especial para pedidos por link (retiro o envio). Su codigo no rota.
  para_llevar boolean not null default false
);

-- 3. PRODUCTOS -----------------------------------------------------------
-- categoria: titulo bajo el que aparece en el menu, ej. "Hamburguesas"
-- ingredientes: los que el cliente puede quitar, ej. {"cebolla","tomate"}
-- extras: lo que puede sumar con su precio, ej. [{"nombre":"Queso","precio":500}]
-- aderezos: salsas gratis que puede elegir, ej. {"Mayonesa","Ketchup"}
-- sabores: si tiene, el cliente elige uno, ej. {"Coca-Cola","Sprite"}
-- presentaciones: si tiene, reemplazan al precio, ej.
--   [{"nombre":"Unidad","unidades":1,"precio":1200},{"nombre":"Docena","unidades":12,"precio":12000}]
-- rellenos: si tiene, el cliente reparte las unidades entre ellos, ej. {"Carne","Pollo"}
create table productos (
  id serial primary key,
  nombre text not null,
  descripcion text not null default '',
  categoria text not null default 'Otros',
  precio numeric(10,2) not null check (precio >= 0),
  foto_url text not null default '',
  ingredientes text[] not null default '{}',
  extras jsonb not null default '[]',
  aderezos text[] not null default '{}',
  sabores text[] not null default '{}',
  presentaciones jsonb not null default '[]',
  rellenos text[] not null default '{}',
  activo boolean not null default true,  -- false: no aparece en el menu (ya no se vende)
  sin_stock boolean not null default false, -- true: aparece como "Sin stock" y no se puede pedir
  -- true: ya esta hecho (bebida, postre): no pasa por cocina. Un pedido de solo estas cosas
  -- va arriba en la caja y al cobrarlo pasa directo a "Listos".
  listo_para_entregar boolean not null default false,
  -- Promos con varias hamburguesas: cuantas trae (2 = "Promo 2 hamburguesas"). Con mas de 1,
  -- el cliente elige que le saca a cada una por separado (pedido: "quitar_piezas").
  piezas int not null default 1 check (piezas between 1 and 6),
  -- Lo acomoda el dueno en menu.html arrastrando: orden dentro de su categoria.
  orden int not null default 0,
  -- Donde se vende: en las mesas (QR) y/o en el link para pedir online (retiro o envio).
  en_mesa boolean not null default true,
  en_link boolean not null default true,
  -- Opciones que se terminaron (ingredientes, extras, salsas, sabores, presentaciones, rellenos),
  -- con el mismo nombre que en sus listas. Las marca la caja en stock.html.
  opciones_sin_stock text[] not null default '{}'
);

-- 4. PEDIDOS -------------------------------------------------------------
-- Estados: nuevo -> pagado (pasa a cocina) -> listo -> entregado
--          Envio en efectivo: nace 'pagado' (va directo a cocina, lo cobra el cadete)
--          nuevo -> vencido (nadie lo pago a tiempo) | cualquiera -> cancelado
-- items guarda una copia de lo pedido, asi un cambio de precio no altera pedidos viejos.
create table pedidos (
  numero serial primary key,
  mesa_id int not null references mesas(id),
  items jsonb not null,
  total numeric(10,2) not null,
  metodo_pago text not null check (metodo_pago in ('efectivo', 'transferencia')),
  estado text not null default 'nuevo'
    check (estado in ('nuevo', 'pagado', 'listo', 'entregado', 'cancelado', 'vencido')),
  creado timestamptz not null default now(),
  -- Solo en pedidos por link: como se entrega y a quien (datos minimos).
  entrega text not null default 'mesa' check (entrega in ('mesa', 'retiro', 'envio')),
  cliente text,
  telefono text,
  direccion text,
  costo_envio numeric(10,2) not null default 0,
  -- true: los mozos ya llevaron las bebidas y postres de un pedido que tambien tiene comida.
  mozos_entregado boolean not null default false
);

-- 5. VENCER PEDIDOS SIN PAGAR --------------------------------------------
-- Pasa a 'vencido' todo pedido 'nuevo' mas viejo que minutos_vencimiento.
-- La llama el panel de caja al cargar y tambien crear_pedido.
create function vencer_pedidos() returns int
language plpgsql security definer set search_path = public as $$
declare
  v_minutos int;
  v_cantidad int;
begin
  select valor::int into v_minutos from config where clave = 'minutos_vencimiento';

  update pedidos set estado = 'vencido'
  where estado = 'nuevo' and creado < now() - make_interval(mins => v_minutos);

  get diagnostics v_cantidad = row_count;
  return v_cantidad;
end $$;

-- 6. CREAR PEDIDO --------------------------------------------------------
-- Unica forma en que un visitante puede crear un pedido.
-- p_items: lista de lineas, cada una asi (solo producto_id y cantidad son obligatorios):
--   {"producto_id":1, "cantidad":2, "quitar":["cebolla"], "extras":["Queso"],
--    "aderezos":["Mayonesa"], "sabor":"Coca-Cola", "presentacion":"Docena",
--    "rellenos":{"Carne":6,"Pollo":6}}
-- En un producto con piezas > 1 (promo de 2 hamburguesas) lo que se saca va por pieza:
--   "quitar_piezas":[["cebolla"],[]] (una lista por hamburguesa).
-- Pedidos por link (mesa con para_llevar): ademas p_entrega ('retiro' o 'envio'),
-- p_cliente, p_telefono y, si es envio, p_direccion.
-- En una mesa normal se ignoran.
-- El total lo calcula la base con sus precios: el del navegador no se usa.
create or replace function crear_pedido(
  p_codigo_mesa text, p_items jsonb, p_metodo_pago text,
  p_entrega text default 'mesa', p_cliente text default null,
  p_telefono text default null, p_direccion text default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_mesa_id int;
  v_para_llevar boolean;
  v_envio numeric(10,2) := 0;
  v_estado text := 'nuevo';
  v_item jsonb;
  v_producto productos;
  v_cantidad int;
  v_quitar text[];
  v_quitar_piezas jsonb;
  v_pieza_json jsonb;
  v_pieza text[];
  v_extras_pedidos text[];
  v_extras jsonb;
  v_aderezos text[];
  v_sabor text;
  v_presentacion jsonb;
  v_unidades int;
  v_rellenos jsonb;
  v_paso int;
  v_agotadas text;
  v_todo_listo boolean := true; -- todo lo pedido esta hecho (bebidas, postres)
  v_base numeric(10,2);
  v_unitario numeric(10,2);
  v_items_final jsonb := '[]';
  v_total numeric(10,2) := 0;
  v_numero int;
begin
  -- Mesa: tiene que existir. "for update" evita dos pedidos a la vez en la misma mesa.
  select id, para_llevar into v_mesa_id, v_para_llevar from mesas where codigo = p_codigo_mesa for update;
  if v_mesa_id is null then
    raise exception 'Mesa inexistente';
  end if;

  if p_metodo_pago is null or p_metodo_pago not in ('efectivo', 'transferencia') then
    raise exception 'Metodo de pago invalido';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'El pedido tiene que tener entre 1 y 30 productos';
  end if;

  perform vencer_pedidos(); -- los viejos sin pagar no bloquean la mesa

  if v_para_llevar then
    -- Pedido por link: se piden los datos minimos para avisar y entregar.
    if p_entrega is null or p_entrega not in ('retiro', 'envio') then
      raise exception 'Elegi retiro o envio';
    end if;
    p_cliente := btrim(p_cliente);
    if coalesce(length(p_cliente), 0) not between 2 and 60 then
      raise exception 'Escribi tu nombre';
    end if;
    p_telefono := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g'); -- solo numeros
    if length(p_telefono) not between 8 and 15 then
      raise exception 'Telefono invalido';
    end if;
    if p_entrega = 'envio' then
      p_direccion := btrim(p_direccion);
      if coalesce(length(p_direccion), 0) not between 5 and 200 then
        raise exception 'Escribi la direccion del envio';
      end if;
      -- Envio en efectivo: lo cobra el cadete al entregar, asi que va directo a cocina.
      if p_metodo_pago = 'efectivo' then
        v_estado := 'pagado';
      end if;
      select coalesce(max(valor::numeric), 0) into v_envio from config where clave = 'costo_envio';
    else
      p_direccion := null;
    end if;
  else
    p_entrega := 'mesa';
    p_cliente := null;
    p_telefono := null;
    p_direccion := null;
    -- Un pedido abierto por mesa (en la de "para llevar" hay muchos a la vez).
    if exists (select 1 from pedidos
               where mesa_id = v_mesa_id and estado in ('nuevo', 'pagado', 'listo')) then
      raise exception 'Esta mesa ya tiene un pedido en curso. Consulta en caja.';
    end if;
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_producto from productos
    where id = (v_item->>'producto_id')::int and activo;
    if v_producto.id is null then
      raise exception 'Producto inexistente o no disponible';
    end if;
    -- Lo que el dueno saco de las mesas o del pedido online no se puede pedir por ahi.
    if (v_para_llevar and not v_producto.en_link) or (not v_para_llevar and not v_producto.en_mesa) then
      raise exception 'Producto inexistente o no disponible';
    end if;

    v_cantidad := (v_item->>'cantidad')::int;
    if v_cantidad is null or v_cantidad < 1 or v_cantidad > 20 then
      raise exception 'Cantidad invalida para %', v_producto.nombre;
    end if;

    -- Solo se puede quitar lo que el producto tiene.
    v_quitar := array(select jsonb_array_elements_text(coalesce(v_item->'quitar', '[]')));
    if not v_quitar <@ v_producto.ingredientes then
      raise exception 'Ingrediente invalido para %', v_producto.nombre;
    end if;
    -- Un ingrediente sin stock se saca solo: el producto va "sin" eso.
    v_quitar := v_quitar || array(select i from unnest(v_producto.ingredientes) i
                                  where i = any(v_producto.opciones_sin_stock) and not i = any(v_quitar));

    -- Promo con varias hamburguesas: lo que se saca va por pieza, una lista por cada una.
    v_quitar_piezas := null;
    if coalesce(jsonb_typeof(v_item->'quitar_piezas'), 'null') <> 'null' then
      if v_producto.piezas < 2 or jsonb_typeof(v_item->'quitar_piezas') <> 'array'
         or jsonb_array_length(v_item->'quitar_piezas') <> v_producto.piezas then
        raise exception 'Ingrediente invalido para %', v_producto.nombre;
      end if;
      v_quitar_piezas := '[]';
      for v_pieza_json in select * from jsonb_array_elements(v_item->'quitar_piezas') loop
        if jsonb_typeof(v_pieza_json) <> 'array' then
          raise exception 'Ingrediente invalido para %', v_producto.nombre;
        end if;
        v_pieza := array(select jsonb_array_elements_text(v_pieza_json));
        if not v_pieza <@ v_producto.ingredientes then
          raise exception 'Ingrediente invalido para %', v_producto.nombre;
        end if;
        v_pieza := v_pieza || array(select i from unnest(v_producto.ingredientes) i
                                    where i = any(v_producto.opciones_sin_stock) and not i = any(v_pieza));
        v_quitar_piezas := v_quitar_piezas || jsonb_build_array(to_jsonb(v_pieza));
      end loop;
      v_quitar := '{}'; -- ya esta en cada pieza
    end if;

    -- Extras: se buscan en el producto para tomar su precio real.
    v_extras_pedidos := array(select jsonb_array_elements_text(coalesce(v_item->'extras', '[]')));
    select coalesce(jsonb_agg(e), '[]') into v_extras
    from jsonb_array_elements(v_producto.extras) e
    where e->>'nombre' = any(v_extras_pedidos);
    if jsonb_array_length(v_extras) <> cardinality(v_extras_pedidos) then
      raise exception 'Extra invalido para %', v_producto.nombre;
    end if;

    -- Aderezos y salsas: gratis, solo los que ofrece el producto.
    v_aderezos := array(select jsonb_array_elements_text(coalesce(v_item->'aderezos', '[]')));
    if not v_aderezos <@ v_producto.aderezos then
      raise exception 'Aderezo invalido para %', v_producto.nombre;
    end if;

    -- Sabor: si el producto tiene sabores, hay que elegir uno de la lista.
    v_sabor := v_item->>'sabor';
    if cardinality(v_producto.sabores) > 0 then
      if v_sabor is null or not v_sabor = any(v_producto.sabores) then
        raise exception 'Elegi un sabor valido para %', v_producto.nombre;
      end if;
    elsif v_sabor is not null then
      raise exception 'Sabor invalido para %', v_producto.nombre;
    end if;

    -- Presentacion (unidad, media docena, docena): si el producto tiene, define precio y unidades.
    v_base := v_producto.precio;
    v_unidades := 1;
    v_presentacion := null;
    if jsonb_array_length(v_producto.presentaciones) > 0 then
      select p into v_presentacion from jsonb_array_elements(v_producto.presentaciones) p
      where p->>'nombre' = v_item->>'presentacion';
      if v_presentacion is null then
        raise exception 'Elegi una presentacion valida para %', v_producto.nombre;
      end if;
      v_base := (v_presentacion->>'precio')::numeric;
      v_unidades := (v_presentacion->>'unidades')::int;
    elsif v_item->>'presentacion' is not null then
      raise exception 'Presentacion invalida para %', v_producto.nombre;
    end if;

    -- Rellenos: {"Carne":12,"Pollo":6}. Se reparten entre todo lo pedido:
    -- 3 medias docenas = 18. Docena o mas: de a media docena (2 gustos por docena).
    v_rellenos := null;
    if cardinality(v_producto.rellenos) > 0 then
      v_rellenos := v_item->'rellenos';
      if coalesce(jsonb_typeof(v_rellenos), 'null') <> 'object'
         or exists (select 1 from jsonb_each_text(v_rellenos) r
                    where not r.key = any(v_producto.rellenos) or r.value !~ '^[0-9]{1,3}$') then
        raise exception 'Relleno invalido para %', v_producto.nombre;
      end if;
      if (select coalesce(sum(r.value::int), 0) from jsonb_each_text(v_rellenos) r) <> v_unidades * v_cantidad then
        raise exception 'Los rellenos de % tienen que sumar %', v_producto.nombre, v_unidades * v_cantidad;
      end if;
      v_paso := case when v_unidades >= 12 and v_unidades % 6 = 0 then 6 else 1 end;
      if exists (select 1 from jsonb_each_text(v_rellenos) r where r.value::int % v_paso <> 0) then
        raise exception 'Los rellenos de % van de a %', v_producto.nombre, v_paso;
      end if;
      -- Se guardan solo los rellenos elegidos (sin los que quedaron en 0).
      select jsonb_object_agg(r.key, r.value::int) into v_rellenos
      from jsonb_each_text(v_rellenos) r where r.value::int > 0;
    elsif coalesce(jsonb_typeof(v_item->'rellenos'), 'null') <> 'null' then
      raise exception 'Relleno invalido para %', v_producto.nombre;
    end if;

    -- Lo elegido que se termino (stock.html): se rechaza para que el cliente lo cambie.
    select string_agg(distinct o, ', ') into v_agotadas
    from unnest(v_extras_pedidos || v_aderezos || array[v_sabor, v_presentacion->>'nombre']
                || array(select jsonb_object_keys(coalesce(v_rellenos, '{}')))) o
    where o = any(v_producto.opciones_sin_stock);
    if v_agotadas is not null then
      raise exception 'Sin stock: % (%). Cambialo en tu pedido.', v_agotadas, v_producto.nombre;
    end if;

    select v_base + coalesce(sum((e->>'precio')::numeric), 0) into v_unitario
    from jsonb_array_elements(v_extras) e;

    v_total := v_total + v_unitario * v_cantidad;
    v_todo_listo := v_todo_listo and v_producto.listo_para_entregar;
    v_items_final := v_items_final || jsonb_build_object(
      'producto_id', v_producto.id,
      'nombre', v_producto.nombre,
      'cantidad', v_cantidad,
      'presentacion', v_presentacion->>'nombre',
      'sabor', v_sabor,
      'rellenos', v_rellenos,
      'quitar', to_jsonb(v_quitar),
      'quitar_piezas', v_quitar_piezas,
      'extras', v_extras,
      'aderezos', to_jsonb(v_aderezos),
      'precio_unitario', v_unitario,
      'subtotal', v_unitario * v_cantidad,
      'sin_cocina', v_producto.listo_para_entregar -- la cocina no lo prepara: lo entrega la caja
    );
  end loop;

  -- Envio en efectivo de cosas ya hechas (una gaseosa, un postre): no pasa por cocina.
  if v_estado = 'pagado' and v_todo_listo then
    v_estado := 'listo';
  end if;

  insert into pedidos (mesa_id, items, total, metodo_pago, estado, entrega, cliente, telefono, direccion, costo_envio)
  values (v_mesa_id, v_items_final, v_total + v_envio, p_metodo_pago, v_estado,
          p_entrega, p_cliente, p_telefono, p_direccion, v_envio)
  returning numero into v_numero;

  return v_numero;
end $$;

-- 6b. ROTAR CODIGOS DE LOS QR ---------------------------------------------
-- Cambia el codigo de todas las mesas: los QR viejos (o sus fotos) dejan de servir.
-- Hacerlo con el local cerrado y reimprimir los QR desde qr.html.
-- No toca la mesa "Para llevar": su link esta publicado en redes.
create function rotar_codigos() returns void
language plpgsql security definer set search_path = public as $$
begin
  -- (Adentro de una funcion "security definer" el usuario es el dueno de la funcion: por eso
  -- se pregunta con puede(), que mira la cuenta que llamo. Desde SQL Editor, puede todo.)
  if not puede('qr') then
    raise exception 'Tu usuario no tiene la pagina de QR' using errcode = '42501';
  end if;
  update mesas set codigo = left(md5(gen_random_uuid()::text), 10) where not para_llevar;
end $$;

-- 6c. SIN STOCK ------------------------------------------------------------
-- Si un pedido trae un producto sin stock, la base lo rechaza (aunque el menu del
-- cliente se haya cargado antes de que la cajera lo marcara en stock.html).
create function rechazar_sin_stock() returns trigger
language plpgsql as $$
declare v_nombres text;
begin
  select string_agg(p.nombre, ', ') into v_nombres
  from jsonb_array_elements(new.items) i
  join productos p on p.id = (i->>'producto_id')::int
  where p.sin_stock;
  if v_nombres is not null then
    raise exception 'Sin stock: %. Sacalo del pedido.', v_nombres;
  end if;
  return new;
end $$;

create trigger pedidos_sin_stock before insert on pedidos
  for each row execute function rechazar_sin_stock();

-- 6d. PEDIDOS POR LINK Y ESTADO PARA EL CLIENTE ------------------------
-- La pagina del cliente pregunta si el link es de una mesa o de "para llevar".
-- Devuelve null si el codigo no existe.
create function es_para_llevar(p_codigo_mesa text) returns boolean
language sql stable security definer set search_path = public as $$
  select para_llevar from mesas where codigo = p_codigo_mesa;
$$;

-- El cliente consulta como va su pedido. Solo devuelve el estado (ni items ni datos).
create function estado_pedido(p_codigo_mesa text, p_numero int) returns text
language sql stable security definer set search_path = public as $$
  select p.estado from pedidos p join mesas m on m.id = p.mesa_id
  where m.codigo = p_codigo_mesa and p.numero = p_numero;
$$;

-- 6e. EL MENU LO CAMBIA EL DUENO ---------------------------------------
-- DUENO: puede cambiar el menu. Se marca en Supabase con este SQL (una vez por cuenta):
--   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"rol":"dueno"}'
--   where email = 'EMAIL_DEL_DUENO';
-- Despues tiene que salir y volver a ingresar. La cajera no puede cambiarse el rol.
create function es_dueno() returns boolean
language sql stable as $$
  select coalesce(auth.jwt()->'app_metadata'->>'rol', '') = 'dueno';
$$;

-- La cajera solo puede cambiar el stock; el resto del producto, solo el dueno.
-- (Desde Table Editor se puede todo: ahi el rol no es "authenticated".)
create function solo_dueno_cambia_menu() returns trigger
language plpgsql as $$
begin
  if current_user = 'authenticated' and not es_dueno()
     and to_jsonb(new) - 'sin_stock' - 'opciones_sin_stock' <> to_jsonb(old) - 'sin_stock' - 'opciones_sin_stock' then
    raise exception 'Solo el dueno puede cambiar el menu' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger productos_solo_dueno before update on productos
  for each row execute function solo_dueno_cambia_menu();

-- 6f. QUE PAGINAS VE CADA USUARIO ----------------------------------------
-- El dueno ve todo. A los demas (caja, cocina...) el dueno les elige las paginas en usuarios.html.
-- Un usuario que no esta en esta tabla ve todas menos "usuarios" (como antes de que existiera).
-- Las cuentas se crean en Supabase > Authentication > Users > Add user.
create table permisos (
  email text primary key check (email = lower(email)),
  paginas text[] not null default '{pedidos}'
    check (paginas <@ array['pedidos','cocina','stock','menu','ventas','qr'])
);

create function mis_paginas() returns text[]
language sql stable security definer set search_path = public as $$
  select case when es_dueno() then array['pedidos','cocina','stock','menu','ventas','qr','usuarios']
    else coalesce((select paginas from permisos where email = lower(auth.jwt()->>'email')),
                  array['pedidos','cocina','stock','menu','ventas','qr']) end;
$$;

-- El candado: las reglas de abajo usan esto, asi la base tambien rechaza lo que no le toca
-- a cada cuenta (no solo se esconde la pagina). Ej: la cocina no puede leer las ventas.
create function puede(p_pagina text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_pagina = any(mis_paginas());
$$;

-- 7. PERMISOS (Row Level Security) ---------------------------------------
-- anon = cualquier visitante con la clave publica.
-- authenticated = la cajera logueada. IMPORTANTE: desactivar el registro de
-- usuarios nuevos en Supabase (Authentication > Sign In / Providers > "Allow new users to sign up").
alter table config enable row level security;
alter table mesas enable row level security;
alter table productos enable row level security;
alter table pedidos enable row level security;
alter table permisos enable row level security;

create policy "todos leen config" on config for select to anon, authenticated using (true);
create policy "todos leen productos activos" on productos for select to anon, authenticated using (activo);
-- Cada regla pide la pagina que la usa (puede(), seccion 6f). El "(select ...)" hace que se
-- calcule una vez por consulta y no por cada fila.
create policy "caja lee mesas" on mesas for select to authenticated
  using ((select puede('pedidos') or puede('cocina') or puede('ventas') or puede('qr')));
-- La cocina solo ve lo que tiene que preparar (cobrado), sin el resto de las ventas.
create policy "caja lee pedidos" on pedidos for select to authenticated
  using ((select puede('pedidos') or puede('ventas')) or (estado = 'pagado' and (select puede('cocina'))));
create policy "caja cambia pedidos" on pedidos for update to authenticated
  using ((select puede('pedidos')));
-- La cocina solo puede pasar un pedido de "pagado" a "listo".
create policy "cocina marca listo" on pedidos for update to authenticated
  using (estado = 'pagado' and (select puede('cocina')))
  with check (estado = 'listo' and (select puede('cocina')));
create policy "caja cambia stock" on productos for update to authenticated
  using ((select puede('stock') or puede('menu')));
create policy "caja lee todo el menu" on productos for select to authenticated using (true);
create policy "dueno agrega productos" on productos for insert to authenticated with check (es_dueno());
-- Recomendados y orden de las categorias (menu.html): solo el dueno.
create policy "dueno cambia config" on config for update to authenticated
  using (es_dueno()) with check (es_dueno());
create policy "cada uno ve sus permisos" on permisos for select to authenticated
  using (es_dueno() or email = lower(auth.jwt()->>'email'));
create policy "dueno cambia permisos" on permisos for all to authenticated
  using (es_dueno()) with check (es_dueno());

-- Permisos sobre las tablas, escritos explicitos: segun el proyecto, Supabase
-- da todos los permisos a anon o no da ninguno. Asi queda igual en los dos casos.
-- La caja solo puede cambiar el estado, no el total ni los productos.
revoke all on config, mesas, productos, pedidos from anon, authenticated;
grant select on config, productos to anon, authenticated;
grant update (valor) on config to authenticated;
grant select on mesas, pedidos to authenticated;
grant update (estado, mozos_entregado) on pedidos to authenticated;
grant update (sin_stock, opciones_sin_stock) on productos to authenticated;
-- Precios y nombres: el permiso esta, pero el trigger productos_solo_dueno deja solo al dueno.
grant insert (nombre, descripcion, categoria, precio, foto_url, ingredientes, extras, aderezos,
              sabores, presentaciones, rellenos, activo, sin_stock, listo_para_entregar, piezas,
              orden, en_mesa, en_link),
      update (nombre, descripcion, categoria, precio, foto_url, ingredientes, extras, aderezos,
              sabores, presentaciones, rellenos, activo, listo_para_entregar, piezas,
              orden, en_mesa, en_link)
  on productos to authenticated;
grant usage on sequence productos_id_seq to authenticated;
revoke all on permisos from anon, authenticated;
grant select, insert, update, delete on permisos to authenticated;

-- Las funciones: crear_pedido para todos, vencer_pedidos solo la caja.
-- Supabase da permiso a anon en cada funcion nueva, por eso se lo sacamos explicito.
revoke execute on function crear_pedido(text, jsonb, text, text, text, text, text) from public;
revoke execute on function vencer_pedidos() from public, anon;
grant execute on function crear_pedido(text, jsonb, text, text, text, text, text) to anon, authenticated;
grant execute on function es_para_llevar(text), estado_pedido(text, int) to anon, authenticated;
grant execute on function vencer_pedidos() to authenticated;
revoke execute on function rotar_codigos() from public, anon;
revoke execute on function mis_paginas() from public, anon;
grant execute on function mis_paginas() to authenticated;
revoke execute on function puede(text) from public, anon;
grant execute on function puede(text) to authenticated;
grant execute on function rotar_codigos() to authenticated;

-- 8. TIEMPO REAL ---------------------------------------------------------
-- Para que el panel de caja reciba los pedidos nuevos sin recargar.
alter publication supabase_realtime add table pedidos;
