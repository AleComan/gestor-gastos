-- Se quita la opción de Viajes: la app ya no la usa.
-- DESTRUCTIVO: borra la tabla `viajes` con todas sus filas, las de TODOS los usuarios, y no se puede deshacer.
-- Solo se pierden los viajes (nombre y fechas): los movimientos no se tocan, porque nunca apuntaron a un viaje.
-- Ejecútala DESPUÉS de publicar la versión sin Viajes: la anterior aún la lee.

begin;

drop table public.viajes;

commit;
