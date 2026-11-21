-- Supabase da por defecto todos los permisos de cada tabla nueva a `authenticated`, también TRUNCATE, REFERENCES y TRIGGER.
-- La app solo necesita leer, añadir, cambiar y borrar filas. TRUNCATE además se salta RLS: vaciaría la tabla de todos.
-- No cambia nada de lo que hace la app. Se puede ejecutar más de una vez.

begin;

revoke truncate, references, trigger on
  public.categorias,
  public.subcategorias,
  public.movimientos,
  public.recurrentes,
  public.notas_mes
from authenticated;

commit;
