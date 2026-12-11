# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
El autor y algunos amigos suyos, cada uno con su cuenta y sus datos, que usan la app desde el móvil (PWA) para apuntar gastos a mano en el momento en que los hace. Cada uno crea su cuenta desde la app, pero solo si su email está en la lista de invitados, que se rellena a mano en Supabase.

## Product Purpose
Gestor de gastos personal para apuntar a mano cada gasto y ver adónde va el dinero: resumen mensual, historial, categorías y subcategorías, tipo de gasto (regla 50/30/20), gastos recurrentes, patrimonio (ahorro acumulado e inversiones apuntadas a mano) y exportación a CSV. El éxito es que apuntar un gasto sea tan rápido que se haga siempre.

## Positioning
Los apuntes son manuales y no reflejan el banco a propósito: la app registra lo que el usuario decide apuntar, no la contabilidad del banco.

## Operating Context
Móvil, a menudo de pie o en la calle, con una mano. Sesión iniciada con login de Supabase. Se publica como web estática en Cloudflare Workers.

## Capabilities and Constraints
- Sin importación del banco, saldos por cuenta ni cotizaciones automáticas. El único saldo es el de Patrimonio.
- Importes enteros en céntimos, mostrados en euros con formato español.
- `importe_centimos` es la parte del usuario y es lo único que cuenta en las estadísticas; `pagado_centimos` solo existe si pagó de más.
- Fechas en hora local.
- Textos de la interfaz en español.
- Gráficos propios en HTML y CSS, sin librerías.
- Colores desde variables de `src/estilos.css`, con tema claro y oscuro.

## Evidence on Hand
Aplicación ya construida y publicada (fase 1). No hay testimonios ni métricas: no inventar ninguno.

## Product Principles
- Apuntar un gasto en pocos toques es lo primero; todo lo demás es secundario.
- Lo apuntado manda sobre el banco: no simular conciliación.
- Los números del usuario son exactos: céntimos enteros y solo su parte cuenta.
- Funciona igual de bien en tema claro y oscuro.

## Accessibility & Inclusion
Sin necesidades especiales declaradas; aplican las buenas prácticas normales (contraste, tamaño táctil).
