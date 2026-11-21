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
- [ ] 11. Quitar código que sobra (exports y ramas muertas). — hecho cuando: grep sin usos, tests y build pasan.
- [ ] 12. Rellenar "Para la mañana". — hecho cuando: está escrito y el último commit hecho.

### Inventario de src/lib (paso 8)

- Sin test: `mesDe`, `nombreMes`, `mesCorto`, `mesEnFrase`, `leerDatos`/`guardarDatos`/`olvidarDatos`, `leerRejilla`/`guardarRejilla`, `leerTema`/`guardarTema`.
- Código muerto: `nombreDelTema` (nadie la usa desde que Ajustes cambió).
- Exports que solo se usan dentro de su archivo: `tapaDe`, `Pendiente`, `DatosGuardados`, `DiaHistorial`.
- Error real: `parsearImporte('0,125')` da 125 € (cuenta ",125" como un grupo de miles tras un 0 inicial) en vez de rechazarlo.

## Para la mañana

<Al terminar, Claude escribe aquí: qué quedó hecho, qué se saltó y por qué, qué migraciones hay que ejecutar y qué revisar primero.>
