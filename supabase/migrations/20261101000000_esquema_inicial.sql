-- Esquema de la fase 1: categorías y movimientos.
-- Los importes se guardan en céntimos para evitar errores de redondeo.

begin;

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  tipo text not null check (tipo in ('gasto', 'ingreso')),
  color text not null default '#64748b',
  icono text not null default '🏷️',
  creada_en timestamptz not null default now(),
  unique (user_id, tipo, nombre),
  -- Destino de la clave foránea compuesta de movimientos.
  unique (id, user_id, tipo)
);

create table public.movimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('gasto', 'ingreso')),
  categoria_id uuid not null,
  -- Lo que cuenta en las estadísticas: tu parte del gasto o el ingreso recibido.
  importe_centimos integer not null check (importe_centimos >= 0),
  -- Solo se rellena si pagaste más de lo que te corresponde.
  pagado_centimos integer,
  fecha date not null default current_date,
  descripcion text,
  creado_en timestamptz not null default now(),
  -- Garantiza que la categoría es del mismo usuario y del mismo tipo.
  foreign key (categoria_id, user_id, tipo)
    references public.categorias (id, user_id, tipo) on delete restrict,
  check (pagado_centimos is null or (tipo = 'gasto' and pagado_centimos >= importe_centimos)),
  check (importe_centimos > 0 or pagado_centimos > 0)
);

create index movimientos_user_fecha_idx on public.movimientos (user_id, fecha desc);
create index movimientos_categoria_idx on public.movimientos (categoria_id);

-- Cada usuario solo puede ver y modificar sus propias filas.
alter table public.categorias enable row level security;
alter table public.movimientos enable row level security;

create policy "categorias_propias" on public.categorias
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "movimientos_propios" on public.movimientos
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Las tablas nuevas no se exponen solas: solo los usuarios con sesión tienen acceso.
grant select, insert, update, delete on public.categorias to authenticated;
grant select, insert, update, delete on public.movimientos to authenticated;

-- Categorías iniciales para cada usuario nuevo.
create function public.crear_categorias_iniciales()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categorias (user_id, nombre, tipo, color, icono)
  values
    (new.id, 'Supermercado', 'gasto', '#16a34a', '🛒'),
    (new.id, 'Restaurantes', 'gasto', '#ea580c', '🍽️'),
    (new.id, 'Ocio', 'gasto', '#9333ea', '🎉'),
    (new.id, 'Transporte', 'gasto', '#2563eb', '🚌'),
    (new.id, 'Alquiler', 'gasto', '#b91c1c', '🏠'),
    (new.id, 'Suscripciones', 'gasto', '#0891b2', '🔁'),
    (new.id, 'Salud', 'gasto', '#db2777', '💊'),
    (new.id, 'Ropa', 'gasto', '#ca8a04', '👕'),
    (new.id, 'Viajes', 'gasto', '#0d9488', '✈️'),
    (new.id, 'Otros gastos', 'gasto', '#64748b', '📦'),
    (new.id, 'Nómina', 'ingreso', '#15803d', '💼'),
    (new.id, 'Otros ingresos', 'ingreso', '#4f46e5', '💰');
  return new;
end;
$$;

revoke execute on function public.crear_categorias_iniciales() from public, anon, authenticated;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_categorias_iniciales();

commit;
