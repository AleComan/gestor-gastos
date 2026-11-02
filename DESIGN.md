---
name: Gestor de gastos
description: Libreta de bolsillo para apuntar gastos con una mano, en papel, tapa verde y bolígrafo rojo y azul.
colors:
  papel: "#f4f1e8"
  hoja: "#fbf9f2"
  tapa: "#1f4a3c"
  sobre-tapa: "#f4f1e8"
  apagado: "#c4d3cb"
  tinta: "#1a2320"
  lapiz: "#565f59"
  renglon: "#d8d4c6"
  pista: "#e4e0d3"
  gasto: "#b3261e"
  ingreso: "#1f4fa8"
  aviso: "#7c5200"
  peligro: "#b3261e"
  accion: "#1f4a3c"
  sobre-accion: "#f4f1e8"
  pizarra: "#141c19"
  pizarra-hoja: "#1c2622"
  pizarra-tapa: "#0c1311"
  tiza: "#edebe0"
  tiza-lapiz: "#a8b0a8"
  pizarra-renglon: "#2e3a34"
  pizarra-pista: "#28332e"
  gasto-tiza: "#ff8f7e"
  ingreso-tiza: "#93bbff"
  aviso-tiza: "#e5b65e"
typography:
  micro:
    fontFamily: "Recursive Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    fontVariation: "'CASL' 1"
  fila:
    fontFamily: "Recursive Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    fontVariation: "'CASL' 1"
  cuerpo:
    fontFamily: "Recursive Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
    fontVariation: "'CASL' 1"
  titulo:
    fontFamily: "Recursive Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    fontVariation: "'CASL' 1"
  grande:
    fontFamily: "Recursive Variable, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    fontFeature: "tnum"
    fontVariation: "'CASL' 1"
  cifra:
    fontFamily: "Recursive Variable, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 15vw, 3.5rem)"
    fontWeight: 600
    fontFeature: "tnum"
    fontVariation: "'CASL' 1"
rounded:
  barra: "2px"
  control: "6px"
  hoja: "12px"
  circulo: "50%"
spacing:
  xs: "6px"
  sm: "12px"
  md: "16px"
  lg: "24px"
components:
  boton-principal:
    backgroundColor: "{colors.accion}"
    textColor: "{colors.sobre-accion}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.control}"
    height: "58px"
  boton:
    backgroundColor: "{colors.hoja}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "8px 18px"
  campo:
    backgroundColor: "{colors.hoja}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "8px 14px"
  pestanas:
    backgroundColor: "{colors.tapa}"
    textColor: "{colors.apagado}"
    typography: "{typography.micro}"
  pestana-activa:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
---

# Design System: Gestor de gastos

## Overview

**Creative North Star: "La libreta de bolsillo"**

La app es una libreta que se saca del bolsillo y se usa de pie, con una mano: apuntar es escribir un renglón en la página de hoy. Ese mundo aporta el tipo de letra, el color, la densidad y un gesto propio. Los controles siguen siendo los estándar de la web, y nada imita papel de verdad: ni texturas, ni espirales, ni tablas disfrazadas de libro de cuentas.

El color trabaja. El papel es el fondo, la tapa verde es la carcasa de la app y los dos bolígrafos dicen si el dinero sale o entra. En oscuro la libreta se vuelve pizarra y tiza, con los mismos papeles para cada color.

Este documento describe el sistema de la fase 1 del rediseño: tokens, tipografía, movimiento y pestañas ya están aplicados en toda la app. Las tarjetas, chips y selectores que aún quedan en pantalla son de transición y no forman parte del sistema; desaparecen en las fases 2 a 6.

**Key Characteristics:**
- Papel y tapa verde en claro, pizarra y tiza en oscuro.
- Un color por significado.
- Una sola familia tipográfica, con seis tamaños.
- Esquinas casi rectas: 2, 6 y 12 px.
- Sin movimiento de adorno: solo se mueve lo que responde a un gesto.

## Colors

Neutros cálidos y verdosos con tres colores de significado, sin marca decorativa.

### Primary
- **Tapa verde botella** (`tapa`, `accion`): la carcasa de la app, las pestañas, el botón principal y lo seleccionado. En oscuro la acción pasa a tiza y la tapa a casi negro.

### Secondary
- **Bolígrafo rojo** (`gasto`): dinero que sale, en importes y barras de gasto.
- **Bolígrafo azul** (`ingreso`): dinero que entra y ahorro.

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

**The Variables Rule.** Ningún color va suelto en un componente: salen de las variables de `src/estilos.css`. Las únicas excepciones son el fondo tras las hojas y el rojo del error en el login, que va sobre tiza en los dos temas.

## Typography

**Familia única:** Recursive Variable, autoalojada desde `@fontsource-variable/recursive/casl.css`, con system-ui de respaldo.

**Character:** Recursive con el eje informal al máximo (`CASL` 1): tiene algo de letra a mano y sigue siendo precisa. Las cifras son tabulares en toda la app.

### Hierarchy
- **Cifra** (600, clamp(2.75rem, 15vw, 3.5rem)): solo el importe que se está escribiendo.
- **Grande** (700, 1.75rem): la cifra principal de una pantalla y el título del login.
- **Título** (700, 1.25rem): título de pantalla, de hoja y cifras destacadas.
- **Cuerpo** (400, 1rem, 1.4): campos, botones y encabezados de sección en 700. Los campos nunca bajan de este tamaño, para que iOS no acerque la pantalla.
- **Fila** (500, 0.875rem): filas de lista, etiquetas y ayudas.
- **Micro** (500, 0.75rem): pestañas, detalles de una fila y ejes de gráficos.

### Named Rules
**The Seis Tamaños Rule.** Solo existen los seis tamaños de `--t-*`. Si algo no encaja, cambia el peso o el color, no añadas un tamaño.

**The Cifras Tabulares Rule.** Todo el texto hereda `tabular-nums`, para que las columnas de dinero no bailen. `font` reinicia este ajuste y el eje informal: cualquier regla que use `font` debe volver a heredarlos.

## Layout

Una columna centrada de 560 px como máximo, con 16 px de margen lateral y las áreas seguras respetadas. Deja 88 px abajo para las pestañas. El móvil es el caso principal; desde 600 px las hojas inferiores pasan a diálogos centrados y las pestañas se alinean con la columna. La lista continua separada por renglones es la forma por defecto de mostrar datos.

## Elevation & Depth

Plano por defecto: la profundidad sale del cambio de color entre papel, hoja y tapa, y de líneas de 1 o 1,5 px. Hay una sola sombra de elevación.

### Shadow Vocabulary
- **Flotante** (`box-shadow: 0 8px 24px rgba(26, 35, 32, 0.16)`; más opaca en oscuro): lo que flota sobre el contenido al desplazarse, como un aviso o el botón fijo.

### Named Rules
**The Una Sombra Rule.** Existe una sola sombra. Lo que no flota no la lleva.

## Shapes

Esquinas casi rectas, como el canto de una libreta: 2 px en barras de gráficos, 6 px en controles y 12 px en hojas inferiores y contenedores. Solo los botones de icono son círculos. Las líneas son finas; las de 1,5 px en tinta abren una sección y las de 1 px en renglón separan filas.

## Components

Precisos y sobrios: el carácter viene de la letra y del color, no de los efectos.

### Buttons
- **Shape:** esquina de 6 px y al menos 44 px de alto.
- **Primary:** fondo de acción y texto sobre acción, en 58 px de alto.
- **Secondary:** fondo de hoja con línea de renglón.
- **Hover / Focus / Active:** con ratón, el borde pasa a tinta; al tocar, baja a 0,62 de opacidad; el foco es un contorno de 2 px.

### Inputs / Fields
- **Style:** 48 px de alto, fondo de hoja, línea de renglón de 1,5 px y esquina de 6 px.
- **Focus:** borde de acción y halo suave de 4 px.
- **Error / Disabled:** el selector inválido lleva borde de peligro; el deshabilitado, fondo de pista.
- **Importe:** cifra en el color de su bolígrafo sobre el papel, con una línea de tinta debajo.

### Navigation
Barra acoplada abajo en la tapa, con cuatro pestañas de icono y etiqueta. La activa tiene fondo de papel y se une a la página de arriba; ese fondo se desliza a la pestaña elegida en 0,3 s.

### Hojas inferiores
Suben desde abajo en 0,3 s sobre un fondo oscurecido, sin desenfoque, con esquinas superiores de 12 px. La confirmación es un diálogo centrado que aparece con un fundido corto.

## Do's and Don'ts

### Do:
- **Do** sacar colores, radios, tamaños y tiempos de las variables de `src/estilos.css` y comprobar los dos temas.
- **Do** usar `--salida` en 0,3 s para lo que se desplaza y 0,15 s para lo que cambia de color o aparece.
- **Do** mantener cada control táctil en 44 px como mínimo.
- **Do** mostrar los importes con cifras tabulares y en euros con formato español.

### Don't:
- **Don't** usar degradados, desenfoques ni sombras nuevas.
- **Don't** animar la entrada de bloques, hacer correr cifras ni dejar animaciones en bucle: un importe nunca enseña un valor falso.
- **Don't** imitar la libreta con texturas de papel, espirales o tablas disfrazadas.
- **Don't** usar el rojo para nada que no sea dinero que sale o una acción destructiva.
- **Don't** meter librerías de gráficos: los gráficos son HTML y CSS propios.
- **Don't** mostrar saldos ni nada que sugiera conciliación bancaria.
