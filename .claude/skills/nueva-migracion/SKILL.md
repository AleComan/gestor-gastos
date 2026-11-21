---
name: nueva-migracion
description: Crea una migración SQL de Supabase para esta app. Úsala al crear o cambiar tablas, columnas, políticas o permisos.
---

1. Crea `supabase/migrations/<AAAAMMDDHHMMSS>_<nombre_en_español>.sql`, con una marca posterior a la de la última migración. No edites migraciones ya existentes.
2. Envuelve el cambio en `begin;` y `commit;`.
3. En cada tabla nueva incluye:
   - `user_id uuid not null default auth.uid() references auth.users (id) on delete cascade`
   - `alter table ... enable row level security`
   - Una política `for all to authenticated` con `using` y `with check` sobre `user_id = (select auth.uid())`
   - `revoke all ... from anon, authenticated` y después `grant select, insert, update, delete ... to authenticated`. Supabase da todos los permisos por defecto, TRUNCATE incluido, que se salta RLS: quitar solo los de `anon` no basta.
   - La consulta de comprobación debe devolver para `authenticated` solo esos cuatro permisos.
4. Guarda el dinero en columnas `integer` en céntimos, con un `check` que limite los valores válidos.
5. No ejecutes el SQL. Enséñaselo al usuario para que lo pegue en el SQL Editor de Supabase y avisa de cualquier paso destructivo.
6. Si cambia lo que lee o escribe la app, actualiza también `src/lib/tipos.ts` y `src/lib/api.ts`.
