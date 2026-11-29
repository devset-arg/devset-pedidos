-- Para proyectos que ya corrieron schema.sql antes de las opciones de productos.
-- (Un proyecto nuevo no lo necesita: ya esta dentro de schema.sql.)
-- Es compatible con la pagina vieja: los productos sin opciones funcionan igual.

alter table productos
  add column categoria text not null default 'Otros',
  add column aderezos text[] not null default '{}',
  add column sabores text[] not null default '{}',
  add column presentaciones jsonb not null default '[]',
  add column rellenos text[] not null default '{}';

insert into config (clave, valor) values ('nombre_local', 'Local de prueba')
on conflict (clave) do nothing;

-- 6. CREAR PEDIDO --------------------------------------------------------
-- Unica forma en que un visitante puede crear un pedido.
-- p_items: lista de lineas, cada una asi (solo producto_id y cantidad son obligatorios):
--   {"producto_id":1, "cantidad":2, "quitar":["cebolla"], "extras":["Queso"],
--    "aderezos":["Mayonesa"], "sabor":"Coca-Cola", "presentacion":"Docena",
--    "rellenos":{"Carne":8,"Pollo":4}}
-- El total lo calcula la base con sus precios: el del navegador no se usa.
create or replace function crear_pedido(p_codigo_mesa text, p_items jsonb, p_metodo_pago text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_mesa_id int;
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
  select id into v_mesa_id from mesas where codigo = p_codigo_mesa for update;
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

  -- Un pedido abierto por mesa. Primero vencemos los viejos para que no bloqueen.
  perform vencer_pedidos();
  if exists (select 1 from pedidos
             where mesa_id = v_mesa_id and estado in ('nuevo', 'pagado', 'listo')) then
    raise exception 'Esta mesa ya tiene un pedido en curso. Consulta en caja.';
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

  insert into pedidos (mesa_id, items, total, metodo_pago)
  values (v_mesa_id, v_items_final, v_total, p_metodo_pago)
  returning numero into v_numero;

  return v_numero;
end $$;
