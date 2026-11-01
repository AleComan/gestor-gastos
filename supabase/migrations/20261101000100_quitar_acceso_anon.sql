-- Sin sesión no se accede a estas tablas, ni siquiera para recibir una lista vacía.
revoke all on public.categorias, public.movimientos from anon;
