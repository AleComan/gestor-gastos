-- Patrimonio: el ahorro acumulado (saldo inicial más los meses) y las inversiones, apuntadas a mano.
-- Ejecútala ANTES de publicar la app: la pestaña Patrimonio y la copia de seguridad leen estas tablas.
-- No toca ningún dato existente.

begin;

create table public.posiciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 60),
  unique (id, user_id)
);

create table public.operaciones_patrimonio (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Vacía en el saldo inicial y en los ajustes, que son del ahorro.
  posicion_id uuid,
  tipo text not null check (tipo in ('inicio', 'ajuste', 'alta', 'aportar', 'vender', 'valor')),
  fecha date not null,
  -- inicio: ahorro de partida. ajuste: diferencia, con signo. alta: lo invertido. aportar: lo metido. vender: lo recibido.
  importe_centimos integer not null default 0,
  -- alta y valor: lo que vale. vender: lo que valía justo antes.
  valor_centimos integer,
  creada_en timestamptz not null default now(),
  -- La posición tiene que ser del mismo usuario: las claves ajenas no pasan por RLS.
  foreign key (posicion_id, user_id) references public.posiciones (id, user_id) on delete cascade,
  check ((tipo in ('inicio', 'ajuste')) = (posicion_id is null)),
  check (
    case tipo
      when 'inicio' then importe_centimos >= 0 and valor_centimos is null
      when 'ajuste' then importe_centimos <> 0 and valor_centimos is null
      when 'aportar' then importe_centimos > 0 and valor_centimos is null
      when 'alta' then importe_centimos >= 0 and valor_centimos is not null and valor_centimos >= 0
      when 'valor' then importe_centimos = 0 and valor_centimos is not null and valor_centimos >= 0
      when 'vender' then importe_centimos > 0 and valor_centimos is not null and valor_centimos >= importe_centimos
    end
  )
);

-- Un solo saldo inicial por usuario.
create unique index operaciones_un_inicio on public.operaciones_patrimonio (user_id) where tipo = 'inicio';
create index operaciones_posicion on public.operaciones_patrimonio (posicion_id, user_id);

alter table public.posiciones enable row level security;
alter table public.operaciones_patrimonio enable row level security;

create policy "posiciones_propias" on public.posiciones
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "operaciones_patrimonio_propias" on public.operaciones_patrimonio
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.posiciones, public.operaciones_patrimonio from anon, authenticated;
grant select, insert, update, delete on public.posiciones, public.operaciones_patrimonio to authenticated;

commit;

-- Comprobación: para `authenticated` solo deben salir SELECT, INSERT, UPDATE y DELETE, y nada para `anon`.
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type)
from information_schema.role_table_grants
where table_name in ('posiciones', 'operaciones_patrimonio') and grantee in ('anon', 'authenticated')
group by 1, 2;
