-- Tipo de gasto habitual de cada categoría de gastos (fijo, necesidad o deseo), opcional.
-- Al apuntar un gasto, la app lo rellena al elegir la categoría; sigue pudiéndose cambiar.
-- Además rellena el de las categorías que ya tienen gastos con tipo: el que más se repite en cada una
-- (si hay empate, el primero por orden alfabético). Se puede cambiar luego en Ajustes.

begin;

alter table public.categorias
  add column tipo_gasto_defecto text check (tipo_gasto_defecto in ('fijo', 'necesidad', 'deseo')),
  add constraint categorias_tipo_gasto_defecto_solo_gastos check (tipo_gasto_defecto is null or tipo = 'gasto');

update public.categorias c
set tipo_gasto_defecto = u.tipo_gasto
from (
  select distinct on (categoria_id) categoria_id, tipo_gasto
  from (
    select categoria_id, tipo_gasto, count(*) as usos
    from public.movimientos
    where tipo = 'gasto' and tipo_gasto is not null
    group by categoria_id, tipo_gasto
  ) t
  order by categoria_id, usos desc, tipo_gasto
) u
where c.id = u.categoria_id;

commit;
