-- Fallos de la app en el móvil de cada usuario, para enterarse sin que nadie tenga que contarlo.
-- La app solo puede añadir filas suyas: no puede leerlas, cambiarlas ni borrarlas. Se leen en el panel de Supabase.
-- Ejecútala ANTES de publicar la app. Sin ella la app funciona igual, pero los fallos no se guardan.

begin;

create table public.errores_cliente (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mensaje text not null check (length(mensaje) between 1 and 1000),
  pila text check (length(pila) <= 4000),
  version text check (length(version) <= 40),
  navegador text check (length(navegador) <= 300),
  creado_en timestamptz not null default now()
);

create index errores_cliente_creado_idx on public.errores_cliente (creado_en desc);

alter table public.errores_cliente enable row level security;

-- Solo insertar: lo que un móvil manda no se puede leer desde otro, ni desde el mismo.
create policy "errores_cliente_insertar_propios" on public.errores_cliente
  for insert to authenticated
  with check (user_id = (select auth.uid()));

revoke all on public.errores_cliente from anon, authenticated;
grant insert on public.errores_cliente to authenticated;

commit;
