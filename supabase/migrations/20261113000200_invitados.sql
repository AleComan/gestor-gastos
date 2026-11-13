-- Registro solo para invitados: una cuenta nueva solo se crea si su email está en `invitados`.
-- Vale para el registro desde la app y para "Add user" en el panel. No afecta a las cuentas que ya existen.
-- Los invitados se añaden desde el panel de Supabase (Table Editor o SQL Editor), en minúsculas.
-- Ejecútala ANTES de activar "Allow new users to sign up": sin ella, cualquiera podría registrarse.

begin;

create table public.invitados (
  email text primary key check (email = lower(email)),
  creado_en timestamptz not null default now()
);

-- Con RLS y sin políticas ni permisos, la app no puede leerla: nadie ve quién está invitado.
alter table public.invitados enable row level security;
revoke all on public.invitados from anon, authenticated;

create function public.solo_invitados()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.invitados where email = lower(new.email)) then
    raise exception 'Este email no está invitado';
  end if;
  return new;
end;
$$;

revoke execute on function public.solo_invitados() from public, anon, authenticated;

create trigger solo_invitados
  before insert on auth.users
  for each row execute function public.solo_invitados();

commit;
