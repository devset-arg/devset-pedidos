-- Parte 2 de 2: crear_pedido recibe la ubicacion. Correr despues de la parte 1, una sola vez.
-- Se borra la version anterior porque cambian los parametros (si no, quedarian dos).
drop function if exists crear_pedido(text, jsonb, text, text, text, text, text);

-- 6. CREAR PEDIDO --------------------------------------------------------
-- Unica forma en que un visitante puede crear un pedido.
-- p_items: lista de lineas, cada una asi (solo producto_id y cantidad son obligatorios):
--   {"producto_id":1, "cantidad":2, "quitar":["cebolla"], "extras":["Queso"],
--    "aderezos":["Mayonesa"], "sabor":"Coca-Cola", "presentacion":"Docena",
--    "rellenos":{"Carne":8,"Pollo":4}}
-- Pedidos por link (mesa con para_llevar): ademas p_entrega ('retiro' o 'envio'),
-- p_cliente, p_telefono y, si es envio, p_direccion y (opcional) p_ubicacion 'lat,lng'.
-- En una mesa normal se ignoran.
-- El total lo calcula la base con sus precios: el del navegador no se usa.
create or replace function crear_pedido(
  p_codigo_mesa text, p_items jsonb, p_metodo_pago text,
  p_entrega text default 'mesa', p_cliente text default null,
  p_telefono text default null, p_direccion text default null, p_ubicacion text default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_mesa_id int;
  v_para_llevar boolean;
  v_envio numeric(10,2) := 0;
  v_item jsonb;
  v_producto productos;
  v_cantidad int;
  v_quitar text[];
  v_extras_pedidos text[];
  v_extras jsonb;
  v_aderezos text[];
  v_sabor text;
  v_presentacion jsonb;
  v_unidades int;
  v_rellenos jsonb;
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
      -- Sin pago previo un envio no se puede cobrar antes de cocinar.
      if p_metodo_pago <> 'transferencia' then
        raise exception 'Los envios se pagan por transferencia';
      end if;
      -- Ubicacion del celular (opcional): "-26.83,-65.21". Cualquier otra cosa se rechaza.
      if p_ubicacion is not null and p_ubicacion !~ '^-?[0-9]{1,2}\.[0-9]{1,7},-?[0-9]{1,3}\.[0-9]{1,7}$' then
        raise exception 'Ubicacion invalida';
      end if;
      select coalesce(max(valor::numeric), 0) into v_envio from config where clave = 'costo_envio';
    else
      p_direccion := null;
      p_ubicacion := null;
    end if;
  else
    p_entrega := 'mesa';
    p_cliente := null;
    p_telefono := null;
    p_direccion := null;
    p_ubicacion := null;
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

    -- Rellenos: {"Carne":8,"Pollo":4}. Tienen que sumar las unidades de la presentacion.
    v_rellenos := null;
    if cardinality(v_producto.rellenos) > 0 then
      v_rellenos := v_item->'rellenos';
      if coalesce(jsonb_typeof(v_rellenos), 'null') <> 'object'
         or exists (select 1 from jsonb_each_text(v_rellenos) r
                    where not r.key = any(v_producto.rellenos) or r.value !~ '^[0-9]{1,3}$') then
        raise exception 'Relleno invalido para %', v_producto.nombre;
      end if;
      if (select coalesce(sum(r.value::int), 0) from jsonb_each_text(v_rellenos) r) <> v_unidades then
        raise exception 'Los rellenos de % tienen que sumar %', v_producto.nombre, v_unidades;
      end if;
      -- Se guardan solo los rellenos elegidos (sin los que quedaron en 0).
      select jsonb_object_agg(r.key, r.value::int) into v_rellenos
      from jsonb_each_text(v_rellenos) r where r.value::int > 0;
    elsif coalesce(jsonb_typeof(v_item->'rellenos'), 'null') <> 'null' then
      raise exception 'Relleno invalido para %', v_producto.nombre;
    end if;

    select v_base + coalesce(sum((e->>'precio')::numeric), 0) into v_unitario
    from jsonb_array_elements(v_extras) e;

    v_total := v_total + v_unitario * v_cantidad;
    v_items_final := v_items_final || jsonb_build_object(
      'producto_id', v_producto.id,
      'nombre', v_producto.nombre,
      'cantidad', v_cantidad,
      'presentacion', v_presentacion->>'nombre',
      'sabor', v_sabor,
      'rellenos', v_rellenos,
      'quitar', to_jsonb(v_quitar),
      'extras', v_extras,
      'aderezos', to_jsonb(v_aderezos),
      'precio_unitario', v_unitario,
      'subtotal', v_unitario * v_cantidad
    );
  end loop;

  insert into pedidos (mesa_id, items, total, metodo_pago, entrega, cliente, telefono, direccion, ubicacion, costo_envio)
  values (v_mesa_id, v_items_final, v_total + v_envio, p_metodo_pago,
          p_entrega, p_cliente, p_telefono, p_direccion, p_ubicacion, v_envio)
  returning numero into v_numero;

  return v_numero;
end $$;

revoke execute on function crear_pedido(text, jsonb, text, text, text, text, text, text) from public;
grant execute on function crear_pedido(text, jsonb, text, text, text, text, text, text) to anon, authenticated;
