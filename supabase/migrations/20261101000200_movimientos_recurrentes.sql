-- Fase 2: movimientos recurrentes (alquiler, nómina).
-- La app crea los movimientos al abrirse: cada regla guarda la fecha de su próxima ocurrencia.

begin;

create table public.recurrentes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('gasto', 'ingreso')),
  categoria_id uuid not null,
  importe_centimos integer not null check (importe_centimos > 0),
  descripcion text,
  -- Si el mes es más corto, se usa su último día.
  dia_del_mes smallint not null check (dia_del_mes between 1 and 31),
  -- Fecha de la próxima ocurrencia que aún no se ha creado.
  proxima date not null,
  activa boolean not null default true,
  creada_en timestamptz not null default now(),
  -- Garantiza que la categoría es del mismo usuario y del mismo tipo.
  foreign key (categoria_id, user_id, tipo)
    references public.categorias (id, user_id, tipo) on delete restrict
);

create index recurrentes_user_idx on public.recurrentes (user_id);

alter table public.recurrentes enable row level security;

create policy "recurrentes_propios" on public.recurrentes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.recurrentes from anon;
grant select, insert, update, delete on public.recurrentes to authenticated;

-- Si borras la regla, los movimientos ya creados se quedan.
alter table public.movimientos
  add column recurrente_id uuid references public.recurrentes (id) on delete set null;

-- Evita duplicados si la app se abre a la vez en dos dispositivos.
-- Los movimientos manuales (recurrente_id nulo) no chocan entre sí.
alter table public.movimientos
  add constraint movimientos_recurrente_fecha_key unique (recurrente_id, fecha);

commit;
