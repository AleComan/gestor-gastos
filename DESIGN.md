---
name: Libreta
description: Libreta de bolsillo para apuntar gastos con una mano, en papel, tapa verde y bolígrafo rojo y azul.
colors:
  papel: '#f4f1e8'
  hoja: '#fbf9f2'
  tapa: '#1f4a3c'
  sobre-tapa: '#f4f1e8'
  apagado: '#c4d3cb'
  tinta: '#1a2320'
  lapiz: '#565f59'
  renglon: '#d8d4c6'
  pista: '#e4e0d3'
  gasto: '#b3261e'
  ingreso: '#1f4fa8'
  aviso: '#7c5200'
  peligro: '#b3261e'
  accion: '#1f4a3c'
  sobre-accion: '#f4f1e8'
  pizarra: '#12211b'
  pizarra-hoja: '#1a2d26'
  pizarra-tapa: '#0b1b16'
  tiza: '#edebe0'
  tiza-lapiz: '#a5b6ab'
  pizarra-renglon: '#2b4036'
  pizarra-pista: '#25372f'
  pizarra-accion: '#c8e4d9'
  gasto-tiza: '#ff8f7e'
  ingreso-tiza: '#93bbff'
  aviso-tiza: '#e5b65e'
typography:
  micro:
    fontFamily: 'Recursive Variable, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 500
    fontVariation: "'CASL' 1"
  fila:
    fontFamily: 'Recursive Variable, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 500
    fontVariation: "'CASL' 1"
  cuerpo:
    fontFamily: 'Recursive Variable, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.4
    fontVariation: "'CASL' 1"
  titulo:
    fontFamily: 'Recursive Variable, system-ui, sans-serif'
    fontSize: '1.25rem'
    fontWeight: 700
    fontVariation: "'CASL' 1"
  grande:
    fontFamily: 'Recursive Variable, system-ui, sans-serif'
    fontSize: '1.75rem'
    fontWeight: 700
    fontFeature: 'tnum'
    fontVariation: "'CASL' 1"
  cifra:
    fontFamily: 'Recursive Variable, system-ui, sans-serif'
    fontSize: 'clamp(2.75rem, 15vw, 3.5rem)'
    fontWeight: 600
    fontFeature: 'tnum'
    fontVariation: "'CASL' 1"
rounded:
  barra: '2px'
  control: '6px'
  hoja: '12px'
  muestra: '50%'
spacing:
  xs: '6px'
  sm: '12px'
  md: '16px'
  lg: '24px'
components:
  boton-principal:
    backgroundColor: '{colors.accion}'
    textColor: '{colors.sobre-accion}'
    typography: '{typography.cuerpo}'
    rounded: '{rounded.control}'
    height: '58px'
  boton:
    backgroundColor: '{colors.hoja}'
    textColor: '{colors.tinta}'
    rounded: '{rounded.control}'
    height: '48px'
    padding: '8px 18px'
  campo:
    textColor: '{colors.tinta}'
    height: '48px'
    padding: '8px 0'
  pestanas:
    backgroundColor: '{colors.tapa}'
    textColor: '{colors.apagado}'
    typography: '{typography.micro}'
  pestana-activa:
    backgroundColor: '{colors.papel}'
    textColor: '{colors.tinta}'
    rounded: '{rounded.control}'
---

# Design System: Libreta

## Overview

**Creative North Star: "La libreta de bolsillo"**

La app es una libreta que se saca del bolsillo y se usa de pie, con una mano: apuntar es escribir un renglón en la página de hoy. Ese mundo aporta el tipo de letra, el color, la densidad y un gesto propio. Los controles siguen siendo los estándar de la web, y nada imita papel de verdad: ni texturas, ni espirales, ni tablas disfrazadas de libro de cuentas.

El color trabaja. El papel es el fondo, la tapa verde es la carcasa de la app y los dos bolígrafos dicen si el dinero sale o entra. En oscuro la libreta se vuelve pizarra y tiza, con los mismos papeles para cada color.

Ajustes > Personalización deja elegir modo (Sistema, Claro, Oscuro), color principal (nueve paletas, que tiñen la barra de abajo, los botones y lo elegido), bolígrafos (nueve parejas fijas de un color cálido para el gasto y uno frío para el ingreso, del clásico rojo y azul a sepia y turquesa; cada tinta contrasta al menos 5:1 con el papel y la pizarra, y no se eligen sueltas para que gasto e ingreso no se confundan), tamaño y trazo de la letra, esquinas y animaciones (Activadas o Desactivadas; sin elegir, sigue la preferencia de movimiento reducido del sistema). Al cambiar el modo o el color principal, el tema nuevo se abre en círculo desde el centro del botón tocado (también con teclado o tocando mientras aún dura otro círculo), en 0,6 s y con una curva que arranca y frena suave. El borde del círculo está difuminado para que los dos temas se fundan, la página dentro del círculo ya está acabada (sin fundidos propios a destiempo) y la barra del sistema toma el color nuevo al terminar. Safari 26 ya no usa esa barra: tiñe la suya de abajo con el fondo de las pestañas y solo lo relee cuando aparecen, así que se quitan y se vuelven a poner en su sitio justo cuando el círculo llega abajo, para que su barra cambie a la vez y no después. Lo demás cambia sin animación. Ninguna paleta es roja, azul ni mostaza, para no chocar con su significado. `src/lib/tema.ts` calcula los colores: la tapa contrasta al menos 7:1 con el papel y todo el texto 4,5:1, con tests. En oscuro, la pizarra y la acción toman el tono de la paleta, para que se note cuál es. Se guarda en el dispositivo (`libreta.tema`) junto a lo calculado, e `index.html` lo aplica en línea sobre `:root` antes de pintar.

**Key Characteristics:**

- Papel y tapa verde en claro, pizarra y tiza en oscuro.
- Un color por significado.
- Una sola familia tipográfica, con seis tamaños.
- Esquinas casi rectas: 2, 6 y 12 px.
- Sin movimiento de adorno: solo se mueve lo que responde a un gesto.

## Colors

Neutros cálidos y verdosos con tres colores de significado, sin marca decorativa.

### Primary

- **Tapa verde botella** (`tapa`, `accion`): la carcasa de la app, las pestañas, el botón principal y lo seleccionado. En oscuro la acción pasa a una tiza con el tono de la paleta y la tapa a casi negro.

### Secondary

- **Bolígrafo rojo** (`gasto`): dinero que sale, en importes y barras de gasto.
- **Bolígrafo azul** (`ingreso`): dinero que entra y ahorro.

### Marcapáginas

- **Cintas** (`cinta-apuntar`, `cinta-historial`, `cinta-resumen`, `cinta-patrimonio`, `cinta-ajustes`): coral, mantequilla, menta, celeste y lavanda. Solo nombran secciones en la barra de abajo; nunca dicen nada del dinero.

### Tertiary

- **Mostaza de aviso** (`aviso`): pasarse de un límite. No es dinero que sale, por eso no es rojo.

### Neutral

- **Papel** (`papel`): fondo de página.
- **Hoja** (`hoja`): lo que se levanta sobre el papel, como campos y hojas inferiores.
- **Tinta** (`tinta`): texto principal.
- **Lápiz** (`lapiz`): texto secundario, siempre por encima de 4,5:1.
- **Renglón** (`renglon`) y **Pista** (`pista`): líneas finas y fondos de barras o controles apagados.
- **Pizarra y tiza** (`pizarra`, `pizarra-hoja`, `pizarra-tapa`, `tiza`, `tiza-lapiz`, `pizarra-renglon`, `pizarra-pista`): sus equivalentes en oscuro, con `gasto-tiza`, `ingreso-tiza` y `aviso-tiza`.

### Named Rules

**The Un Color Por Significado Rule.** Rojo es dinero que sale o una acción destructiva, azul es dinero que entra o ahorro, mostaza es un aviso, verde es acción y selección. Ningún color decora.

**The Variables Rule.** Ningún color va suelto en un componente: salen de las variables de `src/estilos.css`. La única excepción es el fondo tras las hojas.

## Typography

**Familia única:** Recursive Variable, autoalojada desde `@fontsource-variable/recursive/casl.css`, con system-ui de respaldo.

**Character:** Recursive con el eje informal al máximo (`CASL` 1): tiene algo de letra a mano y sigue siendo precisa. Las cifras son tabulares en toda la app.

### Hierarchy

- **Cifra** (600, clamp(2.75rem, 15vw, 3.5rem)): solo el importe que se está escribiendo; baja a Grande si es muy largo y a peso 300 mientras está vacío.
- **Grande** (700, 1.75rem): el importe muy largo y el título del login.
- **Título** (700, 1.25rem): título de pantalla, de hoja y la frase de Resumen.
- **Cuerpo** (400, 1rem, 1.4): campos, botones y encabezados de sección en 700. Los campos nunca bajan de este tamaño, para que iOS no acerque la pantalla.
- **Fila** (500, 0.875rem): filas de lista, etiquetas y ayudas.
- **Micro** (500, 0.75rem): pestañas, detalles de una fila y ejes de gráficos.

### Named Rules

**The Seis Tamaños Rule.** Solo existen los seis tamaños de `--t-*`. Si algo no encaja, cambia el peso o el color, no añadas un tamaño.

**The Cifras Tabulares Rule.** Todo el texto hereda `tabular-nums`, para que las columnas de dinero no bailen. `font` reinicia este ajuste y el eje informal: cualquier regla que use `font` debe volver a heredarlos.

## Layout

Una columna centrada de 560 px como máximo, con 16 px de margen lateral y las áreas seguras respetadas. Deja 88 px abajo para las pestañas. El móvil es el caso principal; desde 600 px las hojas inferiores pasan a diálogos centrados y las pestañas se alinean con la columna. La lista continua separada por renglones es la forma por defecto de mostrar datos.

## Elevation & Depth

Plano por defecto: la profundidad sale del cambio de color entre papel, hoja y tapa, y de líneas de 1 o 1,5 px. Hay una sola sombra de elevación; las del doblez al pasar página solo existen mientras dura.

### Shadow Vocabulary

- **Flotante** (`box-shadow: 0 8px 24px rgba(26, 35, 32, 0.16)`; más opaca en oscuro): lo que flota sobre el contenido al desplazarse, como un aviso o el botón fijo.

### Named Rules

**The Una Sombra Rule.** Existe una sola sombra. Lo que no flota no la lleva.

## Shapes

Esquinas casi rectas, como el canto de una libreta: 2 px en barras de gráficos, 6 px en controles y 12 px en hojas inferiores y diálogos. El círculo queda para las muestras de color de los gráficos. Las líneas son finas; las de 1,5 px en tinta abren una sección y las de 1 px en renglón separan filas. Las secciones no llevan caja.

## Components

Precisos y sobrios: el carácter viene de la letra y del color, no de los efectos.

### Buttons

- **Shape:** esquina de 6 px y al menos 44 px de alto.
- **Primary:** fondo de acción y texto sobre acción, en 58 px de alto.
- **Secondary:** fondo de hoja con línea de renglón.
- **Junto a otro botón:** ambos miden 48 px; manda el color, no el tamaño.
- **Destructivo:** texto rojo mientras solo abre la confirmación; relleno de rojo en el botón que borra de verdad.
- **Icono:** 48 px, sin caja ni fondo.
- **Hover / Focus / Active:** con ratón, el borde pasa a tinta, y las filas, celdas y teclas que se pueden pulsar toman el fondo de pista; al tocar, las filas, celdas y teclas toman ese mismo fondo al instante y lo sueltan con un fundido, los botones sueltos se encogen a 0,96 y los iconos de las celdas y pestañas a 0,85, y vuelven con `--muelle`; el icono de la celda elegida entra con el mismo muelle; los enlaces y el resto bajan a 0,62 de opacidad; el foco es un contorno de 2 px.

### Inputs / Fields

- **Style:** un renglón para escribir encima: 48 px de alto, sin caja y con una línea de tinta de 1,5 px debajo.
- **Focus:** la línea pasa al color de acción y dobla su grosor.
- **Error / Disabled:** la línea del campo inválido es roja; la del deshabilitado, de renglón, con texto en lápiz.
- **Importe:** cifra en el color de su bolígrafo sobre el papel, con una línea de tinta debajo.

### Segmentados

Opciones excluyentes dentro de una línea de tinta de 1 px y 44 px de alto. Un único fondo de acción se desliza a la opción elegida en 0,4 s.

### Rejilla de categorías

Tres columnas de celdas, porque los nombres reales son largos, separadas por renglones, con icono encima y nombre debajo en hasta dos líneas. Una línea de tinta abre la rejilla. En Apuntar cada categoría conserva su hueco, para que el pulgar lo aprenda: una nueva solo entra si se usa bastante más que la menos usada, y ocupa su hueco sin mover las demás. Una categoría elegida desde Todas se muestra en la celda de Todas. El selector de iconos sigue la misma idea, con celdas de 44 px y la elegida rellena de acción.

### Apuntar

Ocupa justo la pantalla, sin desplazar la página: tipo y fecha arriba, la página del día en el espacio que sobre, el importe, seis celdas de categoría, teclado numérico propio y un botón que dice qué va a apuntar o qué falta. Editar usa la misma pantalla, con cerrar y borrar arriba. Un importe con dos decimales está completo: otra cifra empieza uno nuevo y borrar lo corrige. Tras guardar un ingreso, el tipo vuelve a Gasto. La fecha elegida se mantiene durante una tanda y vuelve a Hoy tras 5 minutos fuera de la app. En pantallas de menos de 640 px de alto la página del día se queda en su último renglón, para que apuntar quepa entero y guardar se siga viendo y se pueda deshacer. Si hay un aviso, ocupa el sitio de ese renglón y el importe baja a Grande; el botón principal nunca sale de la pantalla.

**El gesto propio de la app:** al guardar no sale un aviso, sino que el renglón se escribe de izquierda a derecha en 0,6 s en la página del día, con Deshacer al lado durante 8 s. Mientras no se escribe otro importe, Deshacer también está junto al botón principal, al alcance del pulgar. Con animaciones activadas, el móvil vibra 10 ms al guardar (en Android; iOS no lo permite). El importe vuela de la cifra a su renglón en 0,4 s mientras el resto de la pantalla ya está vacío para el siguiente, y se puede seguir tecleando durante el vuelo. Deshacer tacha el renglón de izquierda a derecha en 0,4 s antes de quitarlo.

**Escribir:** solo la cifra recién tecleada sube a su sitio en 0,2 s; borrar no mueve nada y el importe nunca enseña un valor que no sea el escrito. Pasar de gasto a ingreso cambia el color con un fundido, y el subrayado se desliza de una palabra a la otra en 0,4 s tomando el color de su bolígrafo (sin posicionamiento por ancla en el navegador, salta sin deslizarse). Mientras falta algo, el botón principal dice qué y, al tocarlo, sacude lo que hay que rellenar: la cifra, la rejilla o Detalles. Los habituales y las subcategorías aparecen al elegir la categoría, uno tras otro con 30 ms de diferencia.

**Importes habituales:** al elegir categoría sin haber escrito nada, los dos importes que más se repiten en ella aparecen como accesos de un toque junto a las subcategorías. Solo los que se han repetido, y sin contar recurrentes. Una línea los separa de las subcategorías. Al revés también: si se escribe primero un importe que se ha repetido en una categoría, su nombre aparece en ese mismo sitio como acceso de un toque; no se elige solo.

**Tu parte:** en Detalles, al marcar que pagaste de más, "Entre 2 3 4 5 6" rellena tu parte a partes iguales, redondeada al céntimo, y marca el número que coincide con lo escrito.

**Dictar:** si el navegador sabe reconocer voz, un micrófono en lápiz a la izquierda del importe escucha una frase ("12,50 cena con Marta en restaurantes") y rellena el importe, la categoría que nombre (en singular y sin acentos también vale) y lo que sobra como nota; no apunta solo. Mientras escucha va en el color de acción y, en el sitio de los avisos, dice qué decir y que el audio lo procesa Google. Si no entiende nada, lo dice con la frase oída.

**Enlaces y compartir:** `/?categoria=cafes&importe=2,40` abre Apuntar con eso ya puesto (la categoría se busca por nombre, sin acentos), para un atajo o una pegatina NFC. Compartir un texto con la Libreta instalada (un justificante de Bizum) hace lo mismo con el importe que lleve, prefiriendo el que tiene "€". La dirección se limpia al abrir y nunca se apunta nada solo.

**Olvidos:** si la página de hoy está en blanco, ayer no hay nada apuntado a mano y en los 14 días anteriores se apuntó en al menos 10, bajo el título del día sale "Ayer no apuntaste nada." con el enlace "Apuntar para ayer", que pone la fecha en Ayer. Desaparece en cuanto se apunta algo hoy.

**Sin conexión:** apuntar funciona igual. Lo que falta por subir lleva "En el móvil" en su fila, que aparece con un fundido, mientras no hay conexión (con ella no se dice nada, porque sube al momento), se sube solo al volver y se puede corregir o borrar sin esperar. Si el servidor lo rechaza, la fila dice "No se ha podido subir", sigue a la vista para corregirlo y un aviso breve nombra el apunte y ofrece corregirlo. Historial y Resumen avisan en una línea discreta de que muestran lo último guardado y, si hay apuntes pendientes, de que están en el móvil y se subirán solos.

### Historial

Una lista continua agrupada por días, con cada día en una cabecera fina ("Mié 28") y su total solo si tiene varios movimientos. Arriba, el buscador, que se vacía de un toque y busca en todos los meses (los días de otro mes llevan su fecha, "28 oct", y su año si no es el actual; sin conexión busca en lo guardado y lo dice), con el filtro por categoría y los totales de lo que se está viendo. Con filtros activos, una lista vacía ofrece quitarlos. Al poner o quitar el filtro de categoría, las filas y los días que siguen se recolocan en 0,4 s, los que sobran se desvanecen y los nuevos aparecen; el filtro se aplica cuando la hoja ha terminado de bajar, para que las filas no pasen por encima. Con más de 80 filas la lista cambia sin más, y escribir en el buscador nunca anima.

### Resumen

Empieza con una frase que cuenta el mes ("Has gastado 1.240,00 € e ingresado 2.100,00 €. Te quedan 860,00 €."; en pasado si el mes ya acabó), con los importes en el color de su bolígrafo, sin tarjeta ni cifra gigante. Debajo, en letra de ayuda y en una sola línea, la comparación con el mes anterior y, en el mes en curso, la previsión ("Has gastado 40,00 € más que a 11 de noviembre. A final de mes, unos 784 €", redondeada al euro: lo que llevas, los recurrentes del mes pasado que faltan y la mediana del gasto diario de los meses anteriores). Nada más bajo la frase: hasta dos categorías sin tope que ya pasan bastante de lo que sueles gastar en un mes entero (la mediana de los meses anteriores, un 30 % y 20 € por encima como mínimo) llevan su importe en mostaza en "Adónde ha ido", sin frase. Las que tienen tope no se marcan: lo cuenta Topes. La previsión y esa marca necesitan tres meses anteriores con gastos. Bajo la frase, la nota del mes entre comillas con "Editar nota", o el enlace "Añadir nota"; se escribe en una hoja de formulario (guardarla vacía la quita) y en el gráfico de seis meses marca su mes con un punto bajo el nombre.

**Cierre:** durante los 7 primeros días del mes, arriba del todo, "Octubre, cerrado": lo que salió, entró y se ahorró, las tres categorías de más gasto, el gasto suelto más grande (sin recurrentes), los días sin gastar y la nota. "Ver octubre" va a ese mes y "Hecho" lo quita; se recuerda en el móvil (`libreta.cierre`).

**Topes:** tras "Adónde ha ido", cada categoría con tope dice "45,00 € de 80,00 €" (en la línea siguiente si no cabe junto al nombre) sobre una barra que se llena hasta el tope. Al pasarse, la nota pasa a "te pasas 10,00 €" y ella y la barra van en mostaza. En el mes en curso, una línea de tinta marca cuánto del mes ha pasado.

**Días:** el mes en una rejilla de lunes a domingo; cada día lleva el rojo del gasto más o menos intenso (cuatro niveles, en raíz cuadrada para que un gasto grande no apague los demás, sin contar recurrentes), hoy con un contorno de tinta, y los días futuros o sin gasto apagados. Encima, cuántos días sin gastar. Tocar un día pasa a Historial colocado en ese día. Debajo, "Adónde ha ido": categorías con una barra fina que mide su porcentaje real del gasto y abren Historial filtrado; se ven cinco y el resto bajo un enlace. La regla 50/30/20 enseña solo el porcentaje de cada parte, marca el objetivo con una línea de tinta sobre la barra y avisa en mostaza al salirse; el objetivo y los gastos sin tipo se explican plegados en "Cómo se calcula". El gráfico de seis meses cambia de mes al tocarlo sin desplazarse, y tiene su versión en tabla. Al tocar un mes del gráfico la página no se desliza, para no mover el gráfico bajo el dedo: la frase cambia con un fundido de 0,2 s, las secciones se recolocan y lo que aparece o desaparece se funde. "Ver las restantes" hace aparecer las categorías que faltan y baja lo de debajo, y los plegables se abren y cierran en altura en 0,4 s donde el navegador lo permite. Al tocar una categoría se pasa la página a Historial, filtrado por ella.

Arriba, un conmutador Mes / Año; cambiar pasa la página, hacia delante al ir a Año y hacia atrás al volver a Mes. **Año** cambia el selector de mes por uno de año (flechas, sin pasar del actual) y cuenta el año natural: una frase con lo que ha salido, lo que ha entrado y lo ahorrado (con su porcentaje), y, debajo, la media mensual (en el año en curso, solo con los meses ya empezados); las doce barras de gasto, con el más caro en tinta y en negrita (no se repite en la frase), y su tabla; y "Adónde ha ido" con todas las categorías del año, sin enlace a Historial. El año se carga entero al abrirlo, con un esqueleto mientras llega; sin conexión enseña lo que hay en el móvil con un aviso de que puede estar incompleto.

### Patrimonio

Como Resumen, empieza con una frase: el total, el ahorro (en azul) y lo invertido; debajo, solo los enlaces "Ajustar ahorro" y "Cambiar saldo inicial". Sin saldo inicial, solo la explicación y el botón para ponerlo. **Inversiones** es una lista con el valor de cada una y, debajo, lo ganado o perdido sin vender (azul o rojo, siempre con signo), "Vendida" o "Sin apuntes"; bajo el nombre, en lápiz, el día de ese valor ("Valor del 3 nov") solo si tiene más de un mes. Las vendidas van aparte, plegadas al final con lo ganado o perdido al venderlas, para que la lista enseñe solo lo que se tiene. Tocar una abre una hoja con Aportar, Vender y Nuevo valor, sus apuntes (que se borran y se rehacen, no se editan), Cambiar nombre y Borrar inversión. Al crear una se pregunta si se compra ahora (sale del ahorro) o ya se tenía (no sale). **Evolución** apila ahorro (azul) e inversiones (tinta) en los últimos doce meses, con su tabla.

### Ajustes

Tres grupos con título (línea de tinta, como las secciones de Resumen). **Cómo se ve** va primero porque es lo que más se toca: una página de muestra (el lomo en el color de acción, un gasto y un ingreso con los bolígrafos elegidos) que cambia al momento, el modo, el color principal y los bolígrafos en filas de cinco muestras sin nombre a la vista (el de lo elegido va a la derecha del título y cada botón lo lleva para lectores de pantalla). **Tu libreta** reúne Categorías (cuya hoja de gastos pide también un tope al mes opcional), Recurrentes (que, bajo la lista, propone "Se repiten cada mes": lo apuntado a mano una sola vez en cada uno de los tres últimos meses, con la misma categoría e importe y como mucho 6 días de diferencia; tocarlo abre un recurrente nuevo ya relleno que empieza en la próxima fecha que aún no está apuntada), Copia de seguridad (un JSON con todo) y Restaurar una copia (confirma cuánto trae; añade y actualiza por id, no borra nada), Recurrentes, Texto y movimiento y Exportar a CSV en filas de 60 px con título y detalle. **Cuenta** acaba con Cambiar contraseña y Cerrar sesión, con el email como detalle, y debajo la versión (el commit publicado) en letra de ayuda. Categorías, Recurrentes y Texto y movimiento (tamaño de letra, esquinas, animaciones y Restablecer toda la personalización) abren su propia pantalla, con volver arriba y respetando la tecla atrás del móvil. Al entrar se pasa la página hacia delante y al volver hacia atrás, como con las pestañas; si el gesto atrás del sistema ya anima la vuelta, como en iOS, no se añade otra animación. Cambiar contraseña abre una hoja. Exportar y Cerrar sesión actúan al tocar, sin flecha.

### Login e icono

El login es la tapa de la libreta: fondo verde con una etiqueta de papel en el centro ("Libreta" y "Gastos apuntados a mano") y, abajo, una hoja de papel con esquinas superiores de 12 px que lleva el formulario al alcance del pulgar, con los mismos campos de renglón y botón principal que el resto de la app. En oscuro, la línea de la tapa separa la hoja del fondo. La hoja ocupa todo el ancho hasta 560 px y luego se centra. Al entrar o crear la cuenta se abre la libreta: la hoja del formulario baja y se va en 0,4 s, y la tapa gira sobre su lomo, a la izquierda, hacia quien la mira, en 0,6 s, mientras la primera página se acerca desde un poco más atrás. La barra del sistema sigue verde hasta que la tapa se ha abierto. Un enlace bajo el botón cambia a Crear cuenta, que pide la contraseña dos veces y avisa de que hace falta un email invitado. El icono de la app es una hoja de papel, con dos renglones de tinta y uno rojo, en el 60 % central de la tapa.

### Selector de mes

Se queda fijo arriba al desplazar, sobre una línea de tinta. Fuera del mes en curso aparece "Este mes" para volver. Cada mes es una página: al ir al siguiente se pasa la página hacia delante y al anterior hacia atrás, con el selector dentro de la página. Al saltar varios meses, como al volver a "Este mes" desde septiembre en noviembre, se pasa una página por mes viendo los de en medio, siempre en 0,6 s en total: cuantas más páginas, más deprisa pasa cada una (lo que tarda en pintarse cada mes se descuenta de las siguientes) y con seis páginas como mucho, saltando meses repartidos si hay más. Un toque mientras se hojea deja la última página al momento. Tocar un mes del gráfico de Resumen no pasa página.

### Filas de movimiento

Una línea de 44 px con icono de 20 px en lápiz, título, detalle pequeño a continuación e importe alineado a la derecha, separadas por un renglón. El importe de un ingreso va en azul. En Historial, si pagaste más que tu parte, debajo del importe va lo pagado en pequeño ("de 96,00 €").

### Iconos

Un solo trazo de 1,7 px sobre una rejilla de 24. Las categorías eligen del catálogo de `src/lib/iconos.ts`; lo guardado como emoji se traduce a su icono al dibujarlo.

### Estados

Mientras cargan, renglones en blanco sin animación. Una página vacía dice qué pasa con una frase y, si hay algo que hacer, un botón. Si no se ha podido cargar, no dice que está vacía: lo cuenta el aviso de error, que aparece bajando 8 px en 0,4 s y va en el flujo de la página para no tapar controles, con Reintentar. Los fallos puntuales, además, se pueden cerrar. Estar sin conexión no es un error y nunca lo saca.

### Navigation

Barra acoplada abajo en la tapa, con cinco pestañas de icono y etiqueta que son marcapáginas de colores (`--cinta-*`): coral para Apuntar, mantequilla para Historial, menta para Resumen, celeste para Patrimonio y lavanda para Ajustes, claros para destacar sobre cualquier tapa y con texto oscuro (`--sobre-cinta`) en los dos modos. Recogidos, solo asoma su punta de 5 px bajo la página; el de la sección abierta cuelga entero, con un pico de cola de golondrina, y lleva encima el icono y el nombre. Al cambiar, uno se recoge y el otro baja en 0,4 s. A la vez se pasa la página doblándola, como con el pulgar desde la esquina de abajo, en 0,6 s con una curva que se despega despacio, cruza deprisa y se posa: un pliegue inclinado 5° cruza la pantalla de derecha a izquierda, la hoja de encima se recorta en él y lo ya pasado se ve levantado, como el dorso del papel al 40 % del ancho pasado, con el canto algo oscuro, un brillo donde se curva, el pliegue en sombra, una sombra suave sobre la hoja de encima y otra sobre la página que se descubre. Hacia una pestaña de la derecha se va la hoja actual; hacia la izquierda la anterior vuelve y se posa encima, con el mismo doblez al revés. En oscuro el dorso es algo más claro que la pizarra y las sombras, más negras. Los marcapáginas quedan entre la hoja plana y la que se levanta: el doblez les pasa por encima y nunca los corta. Ir a un marcapáginas pasa una sola página aunque haya pestañas en medio, como abrir la libreta por la cinta. Los marcapáginas no se mueven con la página. En oscuro, una línea fina (`--linea-tapa`) separa la barra de la página.

### Hojas inferiores

Suben desde abajo en 0,4 s sobre un fondo oscurecido, sin desenfoque, con esquinas superiores de 12 px y un botón de cerrar junto al título, y bajan igual al cerrarse, las cierre quien las cierre. Hay dos clases:

- **Ligeras** (elegir categoría, filtrar, Detalles): no tienen nada escrito que perder. Llevan un asa arriba y se cierran también arrastrándolas hacia abajo, con el fondo aclarándose a la vez, o tocando fuera.
- **De formulario** (categoría, recurrente, contraseña): sin asa. Siguen al dedo y vuelven a su sitio, y tocar fuera no las cierra, para no perder lo escrito.

La confirmación es un diálogo centrado que aparece y se va con un fundido corto; esa sí se cierra al tocar fuera. Todas se cierran con Escape y con la tecla atrás, y al abrirse el foco va a la ventana y no a su primer campo, para que el móvil no saque el teclado sin pedirlo.

`Hoja` las construye sobre Base UI (`@base-ui/react`), que pone el foco, el bloqueo de la página y el gesto. Es la única librería de interfaz y no trae estilos: el aspecto sigue saliendo de `src/estilos.css`.

## Do's and Don'ts

### Do:

- **Do** sacar colores, radios, tamaños y tiempos de las variables de `src/estilos.css` y comprobar los dos temas. Los colores de la paleta y el fondo los pone `src/lib/tema.ts`: no los fijes en el CSS.
- **Do** usar `--salida` en 0,4 s para lo que se desplaza y 0,2 s para lo que cambia de color o aparece. Las únicas excepciones son el renglón que se escribe y el círculo del tema, en 0,6 s (`--lento`). `--muelle` (un muelle amortiguado que se pasa un poco y se asienta) queda para lo pequeño que vuelve tras pulsarlo, en 0,4 s.
- **Do** dejar que se toque durante cualquier animación: un toque la acaba al momento y llega a lo que hay debajo, para que usar la app deprisa nunca pierda un toque ni una cifra.
- **Do** mantener cada control táctil en 44 px como mínimo.
- **Do** mostrar los importes con cifras tabulares y en euros con formato español.
- **Do** escribir poco y concreto: cada frase dice de qué habla (gasto, ingreso, ahorro) y va a la cifra, con fechas exactas ("a 11 de noviembre") en vez de muletillas ("a estas alturas"). Cómo funciona algo por dentro va plegado o en su hoja, nunca en la pantalla principal.

### Don't:

- **Don't** usar degradados, desenfoques ni sombras nuevas. La única excepción es el doblez al pasar página, que solo existe mientras dura.
- **Don't** animar la entrada de bloques, hacer correr cifras ni dejar animaciones en bucle: un importe nunca enseña un valor falso.
- **Don't** imitar la libreta con texturas de papel, espirales o tablas disfrazadas.
- **Don't** usar el rojo para nada que no sea dinero que sale o una acción destructiva.
- **Don't** meter librerías de gráficos: los gráficos son HTML y CSS propios.
- **Don't** mostrar saldos fuera de Patrimonio ni nada que sugiera conciliación bancaria.
- **Don't** usar frases de relleno o de asistente: "Si sigues como sueles", "Además…", "Parece que…", "La app calcula…", ni una frase nueva para cada dato cuando un color o la cifra bastan.
