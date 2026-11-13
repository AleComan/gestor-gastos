# Gestor de gastos

PWA personal para apuntar gastos a mano desde el móvil. Responde en español.

## Stack
React 19, TypeScript y Vite. Supabase (Postgres, login y RLS), sin backend propio. Publicada en Cloudflare Workers como web estática.

## Comandos
- Arrancar: `npm run dev` (http://localhost:5173, usa el Supabase real de `.env.local`)
- Test: `npm test`
- Tipos y compilación: `npm run build`
- Formato: Prettier, automático tras cada edición con un hook (`npx prettier --write <ruta>` a mano)
- Lint: no hay configurado; el LSP señala los errores de tipos
- Publicar: `npm run deploy` (va a producción: solo si se pide)

## Convenciones
- Código, archivos y textos de la interfaz en español.
- Los importes son enteros en céntimos. Usa `parsearImporte` y `formatearEuros` de `src/lib/importes.ts`.
- `importe_centimos` es la parte del usuario y es lo único que cuenta en las estadísticas. `pagado_centimos` solo se rellena si pagó de más.
- Las fechas van en hora local: usa `src/lib/fechas.ts`, no `toISOString()`.
- El acceso a datos va en `src/lib/api.ts`. La API corta en 1000 filas, así que las lecturas de movimientos se paginan.
- Apuntar nunca espera a la red: lo nuevo entra en la cola de `src/lib/cola.ts` con un id creado en el cliente y se sube después.
- La lógica va en funciones puras en `src/lib/`, con tests en `logica.test.ts`.
- Los gráficos son HTML y CSS propios, sin librerías.
- Los colores salen de las variables de `src/estilos.css`, con tema claro y oscuro.

## Base de datos
Cada cambio es un archivo nuevo en `supabase/migrations/`. No hay CLI enlazada: el usuario lo ejecuta en el SQL Editor. Las tablas nuevas necesitan RLS, políticas por `user_id` y `grant` solo a `authenticated`.

Hay varios usuarios (el autor y algunos amigos). Cada uno crea su cuenta desde la app, pero solo si su email está en la tabla `invitados`, que se rellena a mano en Supabase. Una migración que cambie datos debe filtrar por el usuario al que va dirigida (`where user_id = (select id from auth.users where email = '...')`), nunca recorrer `auth.users` entero: tocaría los datos de todos.

## Límites
- Sin importación del banco ni saldos de cuentas: los apuntes no reflejan el banco a propósito.
- Nunca uses ni pidas la `secret key` de Supabase.
- No añadas `@cloudflare/vite-plugin`: rompe `vitest`.
- No subas TypeScript a la 7: no trae `tsserver.js` y el plugin `typescript-lsp` deja de arrancar.
