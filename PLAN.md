# Plan: resumen del año, Ajustes nuevos y limpieza de src/lib

## Objetivo

Ver cómo fue un año entero (gasto de cada mes, categorías, mes más caro, media, ingresos y ahorro) sin salir del Resumen. Una pestaña Ajustes rediseñada dentro de "Libreta", con las mismas opciones agrupadas de otra forma. Y `src/lib/` con los tests que faltan, sin errores conocidos y sin código muerto.

## Decisiones del usuario

- Resumen del año: conmutador Mes / Año arriba en la pestaña Resumen, sin pestaña nueva.
- Periodo: año natural (enero a diciembre) con flechas para años anteriores.
- Cifras: gasto de cada mes, total por categoría, total + media + mes más caro, ingresos y ahorro (este bloque solo si hay ingresos).
- Ajustes: lo que más usa es Personalización; el resto, poco.
- Dirección de Ajustes: "Personalización a mano". Tema y bolígrafo se cambian en la primera pantalla, sin entrar, con un renglón de muestra que cambia al momento; el resto (Categorías, Recurrentes, Exportar, Contraseña, Cerrar sesión) en un índice compacto debajo. El resto de Personalización (color principal, texto, forma y movimiento) sigue en su subpantalla.

## Reglas de la noche

- Un paso cada vez, en orden. Al acabar uno: `npm test` y `npm run build` sin errores, marcar `- [x]` y commit.
- En el navegador, solo con la cuenta de prueba que ya está iniciada en el panel (`prueba@example.com`, en http://localhost:5173, el Vite que ya estaba arrancado). Si la sesión se ha cerrado, nada de navegador: solo tests.
- Datos de prueba: solo movimientos inventados en esa cuenta. Nunca otra cuenta.
- Navegador: tarea 1, una pasada al final leyendo texto. Tarea 2, capturas en claro y oscuro solo al acabar cada paso.
- Sin subagentes, sin librerías nuevas. Leer solo los archivos que necesite cada paso.
- Las migraciones se escriben en `supabase/migrations/`, pero no se ejecutan. Lo que dependa de ellas se marca `- [-]` con el motivo. (No se espera ninguna.)
- Si un paso necesita una decisión del usuario, se marca `- [-]` con la pregunta y se sigue con el siguiente.
- Nada de `deploy` ni de `push`.

## Pasos

### Tarea 1: resumen del año

- [x] 1. `resumenAnual(movimientos, categorias, año)` en `src/lib/resumen.ts`: gasto e ingreso de cada uno de los 12 meses, total por categoría, mes más caro, media mensual (en el año en curso, entre los meses ya empezados), ingresos, ahorro y % de ahorro. — hecho cuando: tests nuevos en `logica.test.ts` pasan (año vacío, año en curso, ingresos 0, `pagado_centimos` no cuenta).
- [x] 2. Cargar el año: `cargarMovimientos` del 1 de enero al 1 de enero siguiente (ya pagina), solo al abrir la vista del año; sin conexión, lo que haya en memoria con aviso de que puede estar incompleto. — hecho cuando: build sin errores y la vista no rompe la carga de 6 meses de Apuntar/Resumen.
- [x] 3. Vista del año en Resumen según las respuestas (sitio, periodo, cifras): cabecera con total y media, barras de los 12 meses en HTML/CSS con el más caro marcado, categorías del año con barra y %, ingresos y ahorro. Claro y oscuro con variables de `estilos.css`. — hecho cuando: build sin errores y la vista enseña las cifras con año vacío y con datos.
- [x] 4. Pasada en el navegador: apuntar en la cuenta de prueba movimientos inventados en varios meses (gastos, un ingreso, uno con `pagado_centimos`), leer el texto de la vista y cuadrar las cifras a mano. — hecho cuando: las cifras del texto coinciden con las calculadas a mano.

### Tarea 2: Ajustes

- [x] 5. Leer `DESIGN.md` entero y anotar aquí cómo agrupan sus ajustes otras apps (ajustes de iOS, Things, Bear, apps de banco: identidad arriba, grupos con título, acciones peligrosas al final, vista previa de lo que cambia) y la agrupación final. — hecho cuando: la agrupación está escrita en este plan y cubre las 6 opciones (Categorías, Recurrentes, Personalización, Exportar CSV, Cambiar contraseña, Cerrar sesión).
- [x] 6. Nueva pantalla principal de Ajustes con la dirección elegida (`Ajustes.tsx` y su CSS). Mismas acciones, mismos textos de estado (exportando, contraseña cambiada, email), atrás del móvil igual. — hecho cuando: build sin errores, las 6 opciones funcionan como antes y capturas en claro y oscuro.
- [x] 7. Pulido: cabeceras de las subpantallas coherentes con el menú nuevo, tamaños táctiles, foco con teclado, contraste en los dos temas, transición de ida y vuelta. — hecho cuando: capturas en claro y oscuro del menú y de una subpantalla sin fallos visibles.

### Agrupación final de Ajustes (paso 5)

Otras apps (Ajustes de iOS, Things, Bear, apps de banco) ponen arriba lo que se toca a menudo y con vista previa, agrupan el resto con títulos cortos y dejan al final la cuenta y salir. Aquí:

1. **Cómo se ve** (lo más usado, sin entrar): una página de muestra que cambia al momento (tapa, un gasto y un ingreso con los bolígrafos), Modo, Color principal y Bolígrafos en filas compactas sin nombres (el nombre de lo elegido va en una línea) y un enlace "Texto, esquinas y animaciones" que abre la subpantalla Personalización (Texto, Forma y movimiento, Restablecer).
2. **Tu libreta**: Categorías, Recurrentes, Exportar a CSV.
3. **Cuenta**: Cambiar contraseña y Cerrar sesión, con el email en el título del grupo.

### Tarea 3: limpieza de src/lib

- [x] 8. Inventario: funciones exportadas de `src/lib/` sin test en `logica.test.ts` y exports sin uso (grep). — hecho cuando: la lista está escrita aquí debajo.
- [x] 9. Tests que faltan para las funciones puras del inventario. — hecho cuando: pasan y cubren casos borde (fin de mes, céntimos, vacío).
- [x] 10. Errores reales: cada uno con un test que falla antes del arreglo y pasa después. Sin tocar la interfaz. — hecho cuando: tests pasan; si un arreglo cambiaría lo que ve el usuario, se marca `- [-]` y se explica aquí.
- [x] 11. Quitar código que sobra (exports y ramas muertas). — hecho cuando: grep sin usos, tests y build pasan.
- [x] 12. Rellenar "Para la mañana". — hecho cuando: está escrito y el último commit hecho.

### Inventario de src/lib (paso 8)

- Sin test: `mesDe`, `nombreMes`, `mesCorto`, `mesEnFrase`, `leerDatos`/`guardarDatos`/`olvidarDatos`, `leerRejilla`/`guardarRejilla`, `leerTema`/`guardarTema`.
- Código muerto: `nombreDelTema` (nadie la usa desde que Ajustes cambió).
- Exports que solo se usan dentro de su archivo: `tapaDe`, `Pendiente`, `DatosGuardados`, `DiaHistorial`.
- Error real: `parsearImporte('0,125')` da 125 € (cuenta ",125" como un grupo de miles tras un 0 inicial) en vez de rechazarlo.

## Para la mañana

**Hecho (los 12 pasos, 12 commits en la rama `resumen-anual-ajustes`, sin push ni deploy; `npm test` 113 tests y `npm run build` sin errores):**

- **Resumen del año:** conmutador Mes / Año arriba en Resumen (`VistaAnual.tsx`, `resumenAnual` en `resumen.ts`). Año natural con flechas, frase con gasto, ingresos, ahorro y %, media mensual (solo meses empezados en el año en curso), mes más caro, 12 barras con tabla y categorías del año. Carga el año entero paginando solo al abrirlo. Cifras comprobadas en el navegador a mano con la cuenta de prueba: cuadran.
- **Ajustes:** grupos "Cómo se ve" (muestra en vivo, modo, color principal y bolígrafos sin entrar), "Tu libreta" (Categorías, Recurrentes, Texto y movimiento, Exportar) y "Cuenta". Todas las opciones siguen y hacen lo mismo. Capturas en claro y oscuro hechas. `DESIGN.md` actualizado.
- **src/lib:** tests nuevos (fechas, datos y rejilla guardados, tema), `nombreDelTema` borrada (código muerto), cuatro exports que solo se usaban dentro de su archivo ya no se exportan.

**Cambios de comportamiento que debes saber:**

- `parsearImporte` ahora rechaza `0,125` y `0.500`. Antes los leía como 125 € y 500 €. Si lo escribes en un campo de importe, sale el aviso de importe no válido.
- "Personalización" se llama ahora "Texto y movimiento" y solo guarda tamaño de letra, esquinas y animaciones; modo, color y bolígrafos están en la pantalla principal. "Restablecer" pasó a "Restablecer toda la personalización" (sigue restableciendo todo).

**Revisar primero:**

1. Vista del año: solo la vi leyendo texto, sin captura. Mira el gráfico de 12 barras en claro, oscuro y con un mes más caro.
2. Ajustes en el móvil real (Safari): círculo del tema al tocar las muestras pequeñas y gesto atrás.
3. La vista del año no abre Historial al tocar una categoría (no lo pediste; Historial filtra por mes).

**No hecho / no comprobado:**

- Año sin datos y años anteriores: cubiertos con tests, no vistos en pantalla.
- Navegación con teclado y foco en Ajustes no probados a mano (reusa los estilos de siempre).
- `.impeccable/design.json` está desfasado respecto a DESIGN.md; falta `/impeccable document`.

**Datos de prueba:** la cuenta `prueba@example.com` tiene 8 movimientos inventados de 2026 (descripción "prueba"). Bórralos si molestan. No hay migraciones nuevas.

**Aviso:** el Vite del puerto 5173 ya estaba arrancado antes (de otra sesión); el panel lo usó. El que arranqué yo en 5174 lo paré.
