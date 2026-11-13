-- Subcategoría opcional en los recurrentes, que se copia a cada movimiento que generan.
-- Igual que en movimientos: tiene que ser de la misma categoría, y si se borra la subcategoría queda vacía.
-- Ejecútala ANTES de publicar la app: la nueva versión pide esta columna al cargar los recurrentes.

begin;

alter table public.recurrentes add column subcategoria_id uuid;

alter table public.recurrentes
  add constraint recurrentes_subcategoria_fkey
  foreign key (subcategoria_id, categoria_id)
  references public.subcategorias (id, categoria_id)
  on delete set null (subcategoria_id);

create index recurrentes_subcategoria_idx on public.recurrentes (subcategoria_id);

commit;
