-- Parte 1 de 2: pedidos por link (retiro o envio), estado del pedido para el cliente
-- y editor de menu solo para el dueno. Correr una vez en Supabase > SQL Editor
-- (proyectos que ya tenian el schema anterior). Despues correr la parte 2.

-- Configuracion nueva (el local la cambia en Table Editor > config).
insert into config (clave, valor) values
  ('costo_envio', '0'),     -- se suma al total de los envios
  ('whatsapp_local', '')    -- celular del local para recibir comprobantes, ej. 5493815551234
on conflict (clave) do nothing;

-- Mesa especial para los pedidos por link (Instagram, WhatsApp). Su link no cambia al rotar.
alter table mesas add column para_llevar boolean not null default false;
insert into mesas (nombre, para_llevar) values ('Para llevar', true);

-- Datos del cliente: solo en pedidos para retirar o con envio.
alter table pedidos
  add column entrega text not null default 'mesa' check (entrega in ('mesa', 'retiro', 'envio')),
  add column cliente text,
  add column telefono text,
  add column direccion text,
  add column costo_envio numeric(10,2) not null default 0;

-- Rotar codigos: no toca la mesa "Para llevar" (su link esta publicado en redes).
create or replace function rotar_codigos() returns void
language sql security definer set search_path = public as $$
  update mesas set codigo = left(md5(gen_random_uuid()::text), 10) where not para_llevar;
$$;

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

grant execute on function es_para_llevar(text), estado_pedido(text, int) to anon, authenticated;

-- DUENO: puede cambiar el menu. Se marca en Supabase con este SQL (una vez por cuenta):
--   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"rol":"dueno"}'
--   where email = 'EMAIL_DEL_DUENO';
-- Despues tiene que salir y volver a ingresar. La cajera no puede cambiarse el rol.
create function es_dueno() returns boolean
language sql stable as $$
  select coalesce(auth.jwt()->'app_metadata'->>'rol', '') = 'dueno';
$$;

-- La cajera solo puede cambiar sin_stock; el resto del producto, solo el dueno.
-- (Desde Table Editor se puede todo: ahi el rol no es "authenticated".)
create function solo_dueno_cambia_menu() returns trigger
language plpgsql as $$
begin
  if current_user = 'authenticated' and not es_dueno()
     and to_jsonb(new) - 'sin_stock' <> to_jsonb(old) - 'sin_stock' then
    raise exception 'Solo el dueno puede cambiar el menu' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger productos_solo_dueno before update on productos
  for each row execute function solo_dueno_cambia_menu();

create policy "caja lee todo el menu" on productos for select to authenticated using (true);
create policy "dueno agrega productos" on productos for insert to authenticated with check (es_dueno());
grant insert (nombre, descripcion, categoria, precio, foto_url, ingredientes, extras, aderezos,
              sabores, presentaciones, rellenos, activo, sin_stock),
      update (nombre, descripcion, categoria, precio, foto_url, ingredientes, extras, aderezos,
              sabores, presentaciones, rellenos, activo)
  on productos to authenticated;
grant usage on sequence productos_id_seq to authenticated;
