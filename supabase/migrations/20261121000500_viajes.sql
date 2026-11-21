-- Viajes: un nombre y unas fechas. Lo gastado en un viaje son los gastos de esas fechas, sin recurrentes,
-- así que no hace falta marcar cada movimiento. Sin fecha de vuelta, el viaje sigue en curso.
-- Ejecútala ANTES de publicar la app: la pantalla de Viajes carga esta tabla.

begin;

create table public.viajes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 60),
  desde date not null,
  hasta date check (hasta is null or hasta >= desde),
  creado_en timestamptz not null default now()
);

create index viajes_user_idx on public.viajes (user_id);

alter table public.viajes enable row level security;

create policy "viajes_propios" on public.viajes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Supabase da todos los permisos por defecto, TRUNCATE incluido: se quitan todos y se dan solo los necesarios.
revoke all on public.viajes from anon, authenticated;
grant select, insert, update, delete on public.viajes to authenticated;

commit;
