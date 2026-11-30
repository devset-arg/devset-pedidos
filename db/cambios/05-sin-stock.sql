-- Sin stock: la cajera marca un producto como agotado desde stock.html.
-- El cliente lo ve en el menu como "Sin stock" y no lo puede pedir.
-- Correr una vez en Supabase > SQL Editor (proyectos que ya tenian el schema anterior).
-- Diferencia con "activo": activo = false lo saca del menu del todo (ya no se vende);
-- sin_stock = true lo deja a la vista pero sin poder pedirlo (vuelve cuando hay).

alter table productos add column sin_stock boolean not null default false;

-- Si un pedido trae un producto sin stock, la base lo rechaza (aunque el menu del
-- cliente se haya cargado antes de que la cajera lo marcara).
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

-- La cajera puede cambiar solo esta columna de productos (no precios ni nombres).
create policy "caja cambia stock" on productos for update to authenticated using (true);
grant update (sin_stock) on productos to authenticated;
