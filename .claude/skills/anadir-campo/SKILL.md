---
name: anadir-campo
description: Añade un campo a los movimientos o categorías de la app, de la base de datos a la interfaz. Úsala cuando se pida guardar o mostrar un dato nuevo.
---

Recorre estos puntos y salta los que no apliquen:

1. **Base de datos:** crea la migración con la skill `nueva-migracion`.
2. **Tipos:** `src/lib/tipos.ts`.
3. **Lectura:** añade la columna a la consulta en `src/lib/api.ts`. Las columnas están listadas a mano: en movimientos, `COLUMNAS_MOV`; en categorías, el `select` de `cargarCategorias`.
4. **Formulario:** `src/componentes/FormularioMovimiento.tsx`, con su valor inicial al editar y su limpieza tras guardar. Para categorías, `src/componentes/Ajustes.tsx`.
5. **Vistas:** `Historial.tsx` y `Resumen.tsx`, si el dato se muestra o afecta a los totales. Los cálculos van en `src/lib/resumen.ts`.
6. **Exportación:** si es un dato de movimientos, añade la columna en `src/lib/csv.ts`.
7. **Tests:** cubre la lógica nueva en `src/lib/logica.test.ts`.

Al terminar, ejecuta `npm test` y `npm run build`. Recuerda al usuario que debe ejecutar la migración antes de publicar: la consulta falla si la columna aún no existe.
