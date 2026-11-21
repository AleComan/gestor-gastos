-- Tope de gasto al mes, opcional, en cada categoría de gastos. Resumen dice cuánto llevas de él.
-- Ejecútala ANTES de publicar la app: la nueva versión pide esta columna al cargar las categorías.

begin;

alter table public.categorias add column tope_centimos integer;

alter table public.categorias
  add constraint categorias_tope_check
  check (tope_centimos is null or (tope_centimos > 0 and tipo = 'gasto'));

commit;
