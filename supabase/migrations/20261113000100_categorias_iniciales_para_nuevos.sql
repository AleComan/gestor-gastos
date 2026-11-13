-- Las cuentas nuevas empiezan con las categorías actuales de la app, no con las de la primera versión:
-- 13 de gastos y 4 de ingresos, con su icono, su tipo de gasto habitual y unas subcategorías comunes.
-- Solo cambia la función que usa el trigger `al_crear_usuario`: no toca a ningún usuario que ya exista.

begin;

create or replace function public.crear_categorias_iniciales()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categorias (user_id, nombre, tipo, color, icono, tipo_gasto_defecto)
  values
    (new.id, 'Vivienda', 'gasto', '#b91c1c', 'casa', 'fijo'),
    (new.id, 'Facturas y Suministros', 'gasto', '#0ea5e9', 'bombilla', 'fijo'),
    (new.id, 'Suscripciones y Software', 'gasto', '#0891b2', 'repetir', 'fijo'),
    (new.id, 'Supermercado', 'gasto', '#16a34a', 'carrito', 'necesidad'),
    (new.id, 'Transporte', 'gasto', '#2563eb', 'bus', 'necesidad'),
    (new.id, 'Salud', 'gasto', '#db2777', 'cruz', 'necesidad'),
    (new.id, 'Restauración', 'gasto', '#ea580c', 'cubiertos', 'deseo'),
    (new.id, 'Ocio y Entretenimiento', 'gasto', '#9333ea', 'entrada', 'deseo'),
    (new.id, 'Hogar y Compras', 'gasto', '#ca8a04', 'camiseta', 'deseo'),
    (new.id, 'Viajes', 'gasto', '#0d9488', 'avion', 'deseo'),
    (new.id, 'Regalos y Compromisos', 'gasto', '#e11d48', 'regalo', 'deseo'),
    (new.id, 'Servicios y Cuidados', 'gasto', '#8b5cf6', 'tijeras', 'deseo'),
    (new.id, 'Otros gastos', 'gasto', '#64748b', 'caja', null),
    (new.id, 'Nómina', 'ingreso', '#15803d', 'maletin', null),
    (new.id, 'Reembolsos', 'ingreso', '#0d9488', 'devolver', null),
    (new.id, 'Regalos', 'ingreso', '#d946ef', 'regalo', null),
    (new.id, 'Otros ingresos', 'ingreso', '#4f46e5', 'billete', null);

  insert into public.subcategorias (user_id, categoria_id, nombre)
  select new.id, c.id, v.nombre
  from public.categorias c
  join (values
    ('Vivienda', 'Alquiler'),
    ('Facturas y Suministros', 'Electricidad'),
    ('Facturas y Suministros', 'Gas'),
    ('Facturas y Suministros', 'Internet y Telefonía'),
    ('Suscripciones y Software', 'Streaming'),
    ('Suscripciones y Software', 'Música'),
    ('Supermercado', 'Alimentación'),
    ('Supermercado', 'Limpieza y Hogar'),
    ('Supermercado', 'Higiene personal'),
    ('Transporte', 'Transporte público'),
    ('Transporte', 'Combustible'),
    ('Transporte', 'VTC y Taxi'),
    ('Restauración', 'Cafés y Desayunos'),
    ('Restauración', 'Comer fuera'),
    ('Restauración', 'Comida rápida'),
    ('Ocio y Entretenimiento', 'Salidas y Bares'),
    ('Hogar y Compras', 'Ropa y Moda'),
    ('Hogar y Compras', 'Bazar y Menaje'),
    ('Servicios y Cuidados', 'Peluquería')
  ) as v(categoria, nombre) on v.categoria = c.nombre
  where c.user_id = new.id and c.tipo = 'gasto';

  return new;
end;
$$;

-- `create or replace` conserva los permisos, pero se repite por si acaso: nadie debe poder llamarla a mano.
revoke execute on function public.crear_categorias_iniciales() from public, anon, authenticated;

commit;
