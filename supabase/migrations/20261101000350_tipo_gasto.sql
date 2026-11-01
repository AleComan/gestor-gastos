-- Tipo de gasto (fijo, necesidad o deseo), opcional, en movimientos y recurrentes.
-- Solo tiene sentido en gastos; los ingresos lo dejan vacío.

begin;

alter table public.movimientos
  add column tipo_gasto text check (tipo_gasto in ('fijo', 'necesidad', 'deseo')),
  add constraint movimientos_tipo_gasto_solo_gastos check (tipo_gasto is null or tipo = 'gasto');

alter table public.recurrentes
  add column tipo_gasto text check (tipo_gasto in ('fijo', 'necesidad', 'deseo')),
  add constraint recurrentes_tipo_gasto_solo_gastos check (tipo_gasto is null or tipo = 'gasto');

commit;
