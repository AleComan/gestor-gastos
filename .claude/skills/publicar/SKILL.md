---
name: publicar
description: Comprueba la app y la publica en producción.
disable-model-invocation: true
---

1. Ejecuta `npm test`. Si falla, para y explica el error.
2. Comprueba si hay migraciones nuevas en `supabase/migrations/` que requiera este cambio. Si las hay, pregunta si ya se han ejecutado en Supabase y no sigas sin confirmación.
3. Ejecuta `npm run deploy`, que compila y publica.
4. Comprueba que https://gestor-gastos.gestor-gastos.workers.dev/ y `/sw.js` responden 200.
5. Indica el resultado y recuerda que la app instalada se actualiza sola, quizá tras cerrarla y volver a abrirla.
