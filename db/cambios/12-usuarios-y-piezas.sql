-- 12. Usuarios con permisos por pagina y promos con opciones para cada hamburguesa
-- Pegar completo en Supabase > SQL Editor > Run (despues de la 11). Se puede correr de nuevo sin problema.
--
-- 1) permisos: que paginas ve cada usuario del local (lo elige el dueno en usuarios.html).
--    El dueno ve todo. Un usuario que no esta en la tabla ve todo menos "Usuarios", como hasta ahora.
-- 2) productos.piezas: cuantas hamburguesas trae una promo. Con 2, el cliente elige que le saca
--    a cada una. crear_pedido acepta "quitar_piezas" (una lista por hamburguesa).

-- 1) Permisos por pagina
create table if not exists permisos (
  email text primary key check (email = lower(email)),
  paginas text[] not null default '{pedidos}'
    check (paginas <@ array['pedidos','cocina','stock','menu','ventas','qr'])
);
alter table permisos enable row level security;
drop policy if exists "cada uno ve sus permisos" on permisos;
create policy "cada uno ve sus permisos" on permisos for select to authenticated
  using (es_dueno() or email = lower(auth.jwt()->>'email'));
drop policy if exists "dueno cambia permisos" on permisos;
create policy "dueno cambia permisos" on permisos for all to authenticated
  using (es_dueno()) with check (es_dueno());
revoke all on permisos from anon, authenticated;
grant select, insert, update, delete on permisos to authenticated;

create or replace function mis_paginas() returns text[]
language sql stable security definer set search_path = public as $$
  select case when es_dueno() then array['pedidos','cocina','stock','menu','ventas','qr','usuarios']
    else coalesce((select paginas from permisos where email = lower(auth.jwt()->>'email')),
                  array['pedidos','cocina','stock','menu','ventas','qr']) end;
$$;
revoke execute on function mis_paginas() from public, anon;
grant execute on function mis_paginas() to authenticated;

-- 2) Promos con varias hamburguesas
alter table productos add column if not exists piezas int not null default 1;
alter table productos drop constraint if exists productos_piezas_check;
alter table productos add constraint productos_piezas_check check (piezas between 1 and 6);
grant insert (piezas), update (piezas) on productos to authenticated;

-- Las promos de Las Talitas que traen 2 hamburguesas (se cambia en menu.html).
update productos set piezas = 2
where nombre in ('Promo 2 hamburguesas', 'Promo 2 La Mantequita', 'Promo 2 hamburguesas + gaseosa') and activo;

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

revoke execute on function crear_pedido(text, jsonb, text, text, text, text, text) from public;
grant execute on function crear_pedido(text, jsonb, text, text, text, text, text) to anon, authenticated;
