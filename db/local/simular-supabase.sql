-- Solo para probar en un PostgreSQL local, NO correr en Supabase.
-- Crea lo que Supabase ya trae: los roles anon/authenticated con sus permisos
-- por defecto y la publicacion de tiempo real.
create role anon nologin;
create role authenticated nologin;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
create publication supabase_realtime;
