-- Una nota libre por mes ("mudanza", "boda de Ana"), para recordar dentro de un tiempo por qué un mes fue distinto.
-- Ejecútala ANTES de publicar la app: la nueva versión carga las notas al abrir.

begin;

create table public.notas_mes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Como "2026-11".
  mes text not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  texto text not null check (length(trim(texto)) between 1 and 200),
  creada_en timestamptz not null default now(),
  unique (user_id, mes)
);

alter table public.notas_mes enable row level security;

create policy "notas_mes_propias" on public.notas_mes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.notas_mes from anon;
grant select, insert, update, delete on public.notas_mes to authenticated;

commit;
