# Gestor de gastos

PWA personal para apuntar gastos a mano desde el móvil. Responde en español.

## Stack
React 19, TypeScript y Vite. Supabase (Postgres, login y RLS), sin backend propio. Publicada en Cloudflare Workers como web estática.

## Comandos
- Arrancar: `npm run dev` (http://localhost:5173, usa el Supabase real de `.env.local`)
- Probar sin el Supabase real: configuración `demo` de `.claude/launch.json` (`npm run dev -- --mode demo`, puerto 5181). Lee `.env.demo`, así que la app abre desde `localStorage` como si no hubiera red.
- Test: `npm test` (uno solo: `npx vitest run -t "<nombre del test>"`)
- Tipos y compilación: `npm run build`
- Formato: Prettier, automático tras cada edición con un hook (`npx prettier --write <ruta>` a mano)
- Lint: no hay configurado; el LSP señala los errores de tipos
- Probar la versión compilada en el Worker: `npm run preview`
- Publicar: `npm run deploy` (va a producción: solo si se pide)

## Arquitectura
- `src/App.tsx` tiene todo el estado (sesión, categorías, movimientos, cola, mes elegido) y se lo pasa a las pestañas de `src/componentes/`. No hay router ni librería de estado.
- La app abre con lo guardado en `localStorage` (`leerDatos` en `cola.ts`) y luego refresca desde Supabase, así funciona sin conexión.
- La cola se vacía en orden al arrancar, al volver la conexión (`online`) y al volver a la app (`visibilitychange`). Lo que está en la cola manda sobre lo cargado (`fusionarCola`).
- Los fallos sin capturar y los rechazos de la cola se guardan en la tabla `errores_cliente` (`registrarError` en `api.ts`, máximo 5 por sesión, sin importes ni notas). La app solo puede insertar; se leen en el panel de Supabase.
- Las notas del mes (`notas_mes`) se cargan aparte de la carga principal y se guardan con lo demás en `localStorage`: si fallan, la app sigue. El tope de cada categoría va en `categorias.tope_centimos`.
- `?categoria=<nombre>&importe=<importe>` y lo compartido desde otra app (`share_target` del manifiesto, por GET a `/`) rellenan Apuntar al abrir (`precargaDeEnlace` en `interpretar.ts`, que también interpreta el dictado).
- Patrimonio (`patrimonio.ts`): el ahorro no se guarda, se calcula como saldo inicial más ingresos menos gastos desde su fecha, más ajustes y ventas, menos aportaciones. Invertir mueve dinero del ahorro a una posición: nunca es un gasto ni un ingreso. Se carga al abrir la pestaña, sin copia en el móvil ni cola.
- La copia de seguridad (`copia.ts`) incluye todas las tablas y se restaura con `upsert` por id.
- Los recurrentes los crea el cliente al abrir (`generarRecurrentes` en `api.ts`); el `upsert` por `recurrente_id,fecha` evita duplicados si dos dispositivos lo hacen a la vez.
- `PRODUCT.md` y `DESIGN.md` describen el producto y el diseño "Libreta"; léelos antes de cambiar la interfaz.

## Convenciones
- Código, archivos y textos de la interfaz en español.
- Los importes son enteros en céntimos. Usa `parsearImporte` y `formatearEuros` de `src/lib/importes.ts`.
- `importe_centimos` es la parte del usuario y es lo único que cuenta en las estadísticas. `pagado_centimos` solo se rellena si pagó de más.
- Las fechas van en hora local: usa `src/lib/fechas.ts`, no `toISOString()`.
- El acceso a datos va en `src/lib/api.ts`. La API corta en 1000 filas, así que las lecturas de movimientos se paginan.
- Apuntar nunca espera a la red: lo nuevo entra en la cola de `src/lib/cola.ts` con un id creado en el cliente y se sube después.
- La lógica va en funciones puras en `src/lib/`, con tests en `logica.test.ts`.
- Los gráficos son HTML y CSS propios, sin librerías.
- Las ventanas (hojas y confirmaciones) usan `Hoja`, hecha sobre Base UI (`@base-ui/react`): es la única librería de interfaz y no trae estilos.
- Los colores salen de las variables de `src/estilos.css`, con tema claro y oscuro.

## Base de datos
Cada cambio es un archivo nuevo en `supabase/migrations/`. No hay CLI enlazada: el usuario lo ejecuta en el SQL Editor. Las tablas nuevas necesitan RLS, políticas por `user_id` y `grant` solo a `authenticated`.

Hay varios usuarios (el autor y algunos amigos). Cada uno crea su cuenta desde la app, pero solo si su email está en la tabla `invitados`, que se rellena a mano en Supabase. Una migración que cambie datos debe filtrar por el usuario al que va dirigida (`where user_id = (select id from auth.users where email = '...')`), nunca recorrer `auth.users` entero: tocaría los datos de todos.

## Límites
- Sin importación del banco, saldos por cuenta ni cotizaciones automáticas: los apuntes no reflejan el banco a propósito. El único saldo es el de Patrimonio, calculado y a mano.
- Nunca uses ni pidas la `secret key` de Supabase.
- No añadas `@cloudflare/vite-plugin`: rompe `vitest`.
- No subas TypeScript a la 7: no trae `tsserver.js` y el plugin `typescript-lsp` deja de arrancar.

## Compact instructions
Al compactar conserva: la tarea en curso y su criterio de "hecho", archivos tocados, decisiones tomadas y pendientes. Descarta salidas de comandos, logs y lecturas de archivos ya resueltas.
