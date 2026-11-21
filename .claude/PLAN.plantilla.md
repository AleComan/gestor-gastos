# Plan: <qué se construye>

Copia esta plantilla a `PLAN.md` en la raíz, en una rama nueva (nunca en `main`). Mientras queden casillas `- [ ]`, el hook `seguir-plan.mjs` no deja que Claude se pare. Bórralo antes de fusionar la rama en `main`.

## Objetivo

<Qué tiene que poder hacer el usuario al final, en dos o tres frases.>

## Reglas de la noche

- Un paso cada vez, en orden. Al acabar uno: `npm test` y `npm run build` sin errores, marcar `- [x]` y commit.
- En el navegador, solo con la cuenta de prueba que ya está iniciada en el panel. Si la sesión se ha cerrado, nada de navegador: solo tests.
- Las migraciones se escriben en `supabase/migrations/`, pero no se ejecutan. Lo que dependa de ellas se marca `- [-]` con el motivo.
- Si un paso necesita una decisión del usuario, se marca `- [-]` con la pregunta y se sigue con el siguiente.
- Nada de `deploy` ni de `push`.

## Pasos

- [ ] 1. <paso pequeño> — hecho cuando: <test que pasa o comportamiento comprobado>
- [ ] 2. <paso pequeño> — hecho cuando: <...>

## Para la mañana

<Al terminar, Claude escribe aquí: qué quedó hecho, qué se saltó y por qué, qué migraciones hay que ejecutar y qué revisar primero.>
