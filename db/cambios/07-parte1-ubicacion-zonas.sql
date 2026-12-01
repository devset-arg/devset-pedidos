-- Parte 1 de 2: ubicacion del cliente en los envios y localidades con envio.
-- Correr una vez en Supabase > SQL Editor (proyectos que ya tenian la migracion 06). Despues, la parte 2.

-- Localidades donde hay envio, separadas por coma. Vacio = no se muestra ninguna lista.
insert into config (clave, valor) values ('zonas_envio', '') on conflict (clave) do nothing;

-- Opcional, solo envios: 'latitud,longitud' que compartio el celular del cliente.
alter table pedidos add column ubicacion text;
