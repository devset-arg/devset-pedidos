-- Para proyectos que ya corrieron schema.sql antes de la pieza 4.
-- (Un proyecto nuevo no lo necesita: ya esta dentro de schema.sql.)
create function rotar_codigos() returns void
language sql security definer set search_path = public as $$
  update mesas set codigo = left(md5(gen_random_uuid()::text), 10) where true;
$$;
revoke execute on function rotar_codigos() from public, anon;
grant execute on function rotar_codigos() to authenticated;
