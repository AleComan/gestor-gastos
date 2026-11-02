---
name: Gestor de gastos
description: Libreta de gastos para el móvil, en azul y violeta vivos, con esquinas muy redondeadas y rebotes cortos.
colors:
  vivo: "#5b45ff"
  acento: "#4f3df5"
  vivo-claro: "#a9a0ff"
  rosa: "#ff5c9a"
  gasto: "#e6337a"
  peligro: "#c2185b"
  fondo: "#f3f4fb"
  superficie: "#ffffff"
  panel: "#12122b"
  texto: "#12122b"
  texto-2: "#55587a"
  texto-3: "#6a6d8e"
  rejilla: "#e3e4f2"
  eje: "#b6b8d3"
  fondo-oscuro: "#0b0b1a"
  superficie-oscura: "#16162c"
  panel-oscuro: "#1f1f3d"
  login-azul: "#2f5bff"
  login-violeta: "#7b3dff"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 14vw, 4rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
  importe:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 15vw, 3.75rem)"
    fontWeight: 700
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  micro:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
  mini:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
  ayuda:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
  fila:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
  boton-grande:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
  cifra:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
  cifra-grande:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
  titulo-hoja:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
  balance:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 15vw, 4rem)"
    fontWeight: 800
rounded:
  campo: "14px"
  boton: "16px"
  boton-principal: "20px"
  tarjeta: "24px"
  panel: "26px"
  hoja: "28px"
  balance: "30px"
  barra: "6px"
  chip: "12px"
  fila: "15px"
  interior: "18px"
  filo: "2px"
  circulo: "50%"
spacing:
  xs: "6px"
  sm: "12px"
  md: "16px"
  lg: "24px"
components:
  boton:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.label}"
    rounded: "{rounded.boton}"
    height: "48px"
    padding: "8px 18px"
  boton-principal:
    backgroundColor: "{colors.acento}"
    textColor: "#ffffff"
    rounded: "{rounded.boton-principal}"
    height: "58px"
  campo:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    rounded: "{rounded.campo}"
    height: "48px"
    padding: "8px 14px"
  tarjeta:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    rounded: "{rounded.tarjeta}"
    padding: "18px"
  campo-importe:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.rosa}"
    typography: "{typography.importe}"
    rounded: "{rounded.panel}"
    padding: "18px 20px"
  pestanas:
    backgroundColor: "{colors.panel}"
    textColor: "#ffffff"
    rounded: "{rounded.panel}"
    padding: "6px"
---

# Design System: Gestor de gastos

## Overview

**Creative North Star: "La libreta con chispa"**

Una libreta que se abre con una mano, en el móvil, y se apunta en pocos toques. La chispa es el azul y violeta vivos, las esquinas muy redondeadas y un rebote corto cuando algo responde; la libreta es lo que importa: cifras y campos limpios, legibles y grandes.

El carácter es vibrante pero claro. El color y el movimiento dan energía a los bordes (barra de pestañas, tarjeta de balance, login), mientras que donde se lee o se escribe dinero el fondo es sereno y el contraste alto. La densidad es baja: un bloque por idea, apilados en una columna estrecha.

**Key Characteristics:**
- Columna única de 560px máximo, pensada para el pulgar.
- Azul y violeta como identidad; rosa solo para el gasto.
- Esquinas entre 12px y 30px, nada cuadrado.
- Rebote de resorte en lo que se toca; entrada suave en lo que aparece.
- Tema claro y oscuro con las mismas variables.

## Colors

Una paleta de azul-violeta saturado sobre fondos fríos casi blancos (o casi negros en oscuro), con un único contrapunto rosa.

### Primary
- **Violeta vivo** (#5b45ff): el color de marca. Píldora activa de la barra de pestañas, serie de ingresos y selección de texto.
- **Violeta de acción** (#4f3df5): botón principal, foco y bordes activos de campos. Es la variable `--acento`.
- **Lavanda** (#a9a0ff): ingresos sobre el panel oscuro y estados "ok" en tema oscuro.

### Secondary
- **Rosa gasto** (#ff5c9a): el importe que se teclea sobre el panel oscuro. En series y gráficos de gasto se usa su versión más profunda (#e6337a).
- **Rosa error** (#c2185b): peligro y borrados. Con su tinte suave (`--peligro-suave`) para avisos.

### Neutral
- **Niebla azulada** (#f3f4fb): fondo de página claro.
- **Blanco** (#ffffff): superficie de tarjetas y campos.
- **Tinta noche** (#12122b): texto y panel oscuro (campo de importe, barra de pestañas).
- **Pizarra** (#55587a) y **Pizarra suave** (#6a6d8e): texto secundario y terciario.
- **Rejilla** (#e3e4f2) y **Eje** (#b6b8d3): líneas de gráficos y bordes discontinuos.
- Tema oscuro: fondo #0b0b1a, superficie #16162c, panel #1f1f3d, texto #f2f2fb.

### Named Rules
**The Rosa Es Gasto Rule.** El rosa significa dinero que sale. No se usa como decoración ni para marca; el violeta es la marca.

**The Variables Rule.** Ningún color va suelto en un componente: salen de las variables de `src/estilos.css`, que ya cambian con el tema. La excepción es el login y la tarjeta de balance, que llevan su propio degradado azul-violeta (#2f5bff → #7b3dff) igual en los dos temas.

**The Balance Cuenta Rule.** La tarjeta de balance es azul-violeta si sobra dinero y rosa (#b3125f → #d92a63) si se gasta más de lo que entra.

## Typography

**Display, Headline y Body:** Bricolage Grotesque Variable (con system-ui como respaldo)

**Character:** Una sola familia variable, de trazo con personalidad, que se vuelve ancha y pesada en titulares y se queda neutra en el cuerpo. La jerarquía sale del peso (400 a 800) y del tracking negativo, no de cambiar de fuente.

### Hierarchy
- **Display** (800, clamp(2.75rem, 14vw, 4rem), 0.98): título del login, con tracking -0.04em.
- **Headline** (800, 1.875rem, 1.1): título de pantalla.
- **Title** (700, 1.1875rem): encabezados de tarjeta; en las hojas inferiores sube a 1.5rem/800.
- **Body** (400, 1rem, 1.4): campos y texto corrido.
- **Label** (500, 0.875rem): etiquetas de campo y ayudas, en Pizarra.
- **Pasos intermedios** (0.6875 a 1.5rem, más el balance fluido de 2.5 a 4rem): etiquetas de pestañas (0.6875), ayudas y filas (0.8125 a 0.9375), botón principal (1.125), cifras de tarjetas (1.3125 a 1.375) y título de hoja (1.5). Son los que ya usa la app; no inventes tamaños fuera de ellos.
- **Importe** (700, clamp(2.75rem, 15vw, 3.75rem)): la cifra que se teclea, con cifras tabulares.

### Named Rules
**The Cifras Tabulares Rule.** Todo importe usa `font-variant-numeric: tabular-nums`, para que las columnas de dinero no bailen.

## Layout

Una columna centrada de 560px de ancho máximo con 16px de margen lateral. Deja 112px de aire abajo para la barra de pestañas flotante y respeta las áreas seguras (`env(safe-area-inset-*)`). Los bloques se apilan con huecos de 12 a 20px; los campos de una fila comparten el ancho con `grid`. El móvil es el caso principal; a partir de 600px las hojas inferiores pasan a diálogos centrados.

Cada bloque entra con un desplazamiento de 16px y fundido, escalonado de 50ms en 50ms hasta el quinto.

## Elevation & Depth

Casi plano: la profundidad sale de la capa (tarjeta blanca sobre fondo azulado, panel oscuro sobre fondo claro) y de bordes de 1px o 1,5px en `--borde`. Hay una única sombra de elevación, `0 12px 32px` (`--sombra`); los anillos de foco y de borde (`0 0 0 Npx`) no cuentan como sombra. Está reservada para lo que flota: la barra de pestañas, las hojas y el botón principal al pasar el ratón.

### Named Rules
**The Una Sombra Rule.** Existe una sola sombra de elevación. Lo que no flota no la lleva; los anillos de foco no cuentan.

## Shapes

Lenguaje de esquinas generosas y crecientes con el tamaño (de 12px a 30px; 2px solo en las barras del gráfico): campos 14px, botones 16px, botón principal 20px, tarjetas 24px, panel e importe 26px, hojas 28px y tarjeta de balance 30px. Los botones de icono son círculos de 44px. Las barras de gráfico usan 6px. Los bordes son finos; el borde discontinuo marca "añadir".

## Components

### Buttons
- **Shape:** esquina de 16px; el principal sube a 20px y a 58px de alto.
- **Primary:** fondo violeta de acción, texto blanco, 1,125rem y peso 700.
- **Secondary:** superficie blanca con borde de 1,5px; el de "añadir" es transparente con borde discontinuo.
- **Hover / Focus / Active:** al tocar, se encoge a 0,95 con resorte; con ratón sube 2px y el borde pasa a `--texto`. Foco: contorno de 2px en `--foco`.

### Fields
- **Style:** 48px de alto, borde de 1,5px, esquina de 14px, fondo de superficie.
- **Focus:** borde violeta y halo de 4px (`--acento-suave`).
- **Selector:** misma forma que un campo. Si depende de otro, sale inhabilitado y al habilitarse funde el color y se asienta, sin destellos; el desplegable aparece con resorte donde el navegador lo permite y es el nativo en el resto.
- **Importe:** panel oscuro de 26px con la cifra en rosa (en lavanda para ingresos) y un doble anillo al enfocar.

### Cards
- **Corner Style:** 24px.
- **Background:** superficie, con borde de 1px.
- **Padding:** 18px.
- **Balance:** degradado diagonal, 30px, con un círculo translúcido que orbita despacio.

### Navigation
Barra flotante inferior en el panel oscuro, de 4 pestañas con icono y etiqueta de 0,6875rem. Una píldora violeta se desliza hasta la pestaña activa con resorte. Toda pestaña mide al menos 56px de alto.

### Hojas inferiores
Diálogos que suben desde abajo con esquina superior de 28px y resorte; el de confirmación es una tarjeta centrada de 360px que rebota al aparecer.

## Do's and Don'ts

### Do:
- **Do** sacar todos los colores de las variables de `src/estilos.css` y comprobar ambos temas.
- **Do** mantener cada control táctil en 44px como mínimo (los botones y campos, en 48px).
- **Do** usar el resorte (`--muelle`) para lo que se toca y la salida suave (`--salida`) para lo que aparece.
- **Do** mostrar los importes con cifras tabulares y en euros con formato español.

### Don't:
- **Don't** usar el rosa para decorar: es el color del gasto.
- **Don't** añadir sombras de elevación nuevas; hay una sola.
- **Don't** meter librerías de gráficos: los gráficos son HTML y CSS propios.
- **Don't** mostrar saldos ni nada que sugiera conciliación bancaria.
- **Don't** dejar un `transform` puesto tras una animación de entrada (no usar `forwards`).
