-- 13. Candado por pagina: la base rechaza lo que no le toca a cada cuenta
-- Pegar completo en Supabase > SQL Editor > Run (despues de la 12). Se puede correr de nuevo sin problema.
--
-- Hasta la 12, cada usuario veia solo sus paginas, pero la base dejaba leer y cambiar todo a
-- cualquier cuenta del local. Con esto, la base tambien lo controla:
--   - Pedidos: los lee quien tiene Pedidos o Ventas. La Cocina solo ve los cobrados (los que prepara).
--   - Cambiar el estado: quien tiene Pedidos. La Cocina solo puede pasar de cobrado a listo.
--   - Stock: lo cambia quien tiene Stock o Menu (precios y nombres siguen siendo solo del dueno).
--   - Mesas: las lee quien tiene Pedidos, Cocina, Ventas o QR. Rotar los QR: solo quien tiene QR.
-- El dueno puede todo. Una cuenta que no esta en Usuarios puede todo menos Usuarios (como antes).

create or replace function puede(p_pagina text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_pagina = any(mis_paginas());
$$;
revoke execute on function puede(text) from public, anon;
grant execute on function puede(text) to authenticated;

drop policy if exists "caja lee mesas" on mesas;
create policy "caja lee mesas" on mesas for select to authenticated
  using ((select puede('pedidos') or puede('cocina') or puede('ventas') or puede('qr')));

drop policy if exists "caja lee pedidos" on pedidos;
create policy "caja lee pedidos" on pedidos for select to authenticated
  using ((select puede('pedidos') or puede('ventas')) or (estado = 'pagado' and (select puede('cocina'))));

drop policy if exists "caja cambia pedidos" on pedidos;
create policy "caja cambia pedidos" on pedidos for update to authenticated
  using ((select puede('pedidos')));

drop policy if exists "cocina marca listo" on pedidos;
create policy "cocina marca listo" on pedidos for update to authenticated
  using (estado = 'pagado' and (select puede('cocina')))
  with check (estado = 'listo' and (select puede('cocina')));

drop policy if exists "caja cambia stock" on productos;
create policy "caja cambia stock" on productos for update to authenticated
  using ((select puede('stock') or puede('menu')));

create or replace function rotar_codigos() returns void
language plpgsql security definer set search_path = public as $$
begin
  -- (Adentro de una funcion "security definer" el usuario es el dueno de la funcion: por eso
  -- se pregunta con puede(), que mira la cuenta que llamo. Desde SQL Editor, puede todo.)
  if not puede('qr') then
    raise exception 'Tu usuario no tiene la pagina de QR' using errcode = '42501';
  end if;
  update mesas set codigo = left(md5(gen_random_uuid()::text), 10) where not para_llevar;
end $$;
revoke execute on function rotar_codigos() from public, anon;
grant execute on function rotar_codigos() to authenticated;
