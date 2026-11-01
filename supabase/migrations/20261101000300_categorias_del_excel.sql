-- Adapta las categorías a las del Excel de 2026 (mezcladas con las que ya había).
-- Se renombra en vez de borrar para no romper movimientos ni recurrentes.

begin;

-- Renombres. Solo si el nombre nuevo no existe ya, para no chocar con unique (user_id, tipo, nombre).
update public.categorias c set nombre = n.nuevo
from (values
  ('Alquiler', 'Vivienda'),
  ('Restaurantes', 'Restauración'),
  ('Ocio', 'Ocio y Entretenimiento'),
  ('Suscripciones', 'Suscripciones y Software'),
  ('Ropa', 'Hogar y Compras')
) as n(viejo, nuevo)
where c.tipo = 'gasto' and c.nombre = n.viejo
  and not exists (
    select 1 from public.categorias x
    where x.user_id = c.user_id and x.tipo = 'gasto' and x.nombre = n.nuevo
  );

-- Categorías nuevas para quien ya tiene cuenta.
insert into public.categorias (user_id, nombre, tipo, color, icono)
select u.id, v.nombre, v.tipo, v.color, v.icono
from auth.users u
cross join (values
  ('Facturas y Suministros', 'gasto', '#0ea5e9', '💡'),
  ('Regalos y Compromisos', 'gasto', '#e11d48', '🎁'),
  ('Servicios y Cuidados', 'gasto', '#8b5cf6', '💈'),
  ('Reembolsos', 'ingreso', '#0d9488', '↩️'),
  ('Regalos', 'ingreso', '#d946ef', '🎁')
) as v(nombre, tipo, color, icono)
on conflict (user_id, tipo, nombre) do nothing;

commit;
