-- Subcategorías: un nivel opcional dentro de cada categoría (Restauración > Cafés y Desayunos).

begin;

-- Destino de la clave foránea compuesta de subcategorias.
alter table public.categorias add constraint categorias_id_user_key unique (id, user_id);

create table public.subcategorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  categoria_id uuid not null,
  nombre text not null check (length(trim(nombre)) > 0),
  creada_en timestamptz not null default now(),
  -- Garantiza que la categoría es del mismo usuario.
  foreign key (categoria_id, user_id)
    references public.categorias (id, user_id) on delete cascade,
  unique (categoria_id, nombre),
  -- Destino de la clave foránea compuesta de movimientos.
  unique (id, categoria_id)
);

create index subcategorias_user_idx on public.subcategorias (user_id);

alter table public.subcategorias enable row level security;

create policy "subcategorias_propias" on public.subcategorias
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.subcategorias from anon;
grant select, insert, update, delete on public.subcategorias to authenticated;

-- Si borras la subcategoría, los movimientos se quedan sin ella (conservan la categoría).
-- La clave compuesta garantiza que la subcategoría es de la categoría del movimiento.
alter table public.movimientos add column subcategoria_id uuid;

alter table public.movimientos
  add constraint movimientos_subcategoria_fkey
  foreign key (subcategoria_id, categoria_id)
  references public.subcategorias (id, categoria_id)
  on delete set null (subcategoria_id);

create index movimientos_subcategoria_idx on public.movimientos (subcategoria_id);

commit;
