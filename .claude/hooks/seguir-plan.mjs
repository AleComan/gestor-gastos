// Hook Stop: mientras PLAN.md tenga pasos sin marcar ("- [ ]"), Claude no se para y sigue con el siguiente.
// PLAN.md solo existe en la rama del trabajo largo; sin él, o con todo marcado, no hace nada.
// Tope de continuaciones por sesión para que un paso que falla siempre no gaste el plan entero.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOPE = 60;
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const plan = join(raiz, 'PLAN.md');

let entrada = '';
for await (const trozo of process.stdin) entrada += trozo;
const { session_id = 'sin-sesion' } = JSON.parse(entrada || '{}');

if (existsSync(plan)) {
  const pendientes = readFileSync(plan, 'utf8')
    .split(/\r?\n/)
    .filter((linea) => /^\s*- \[ \]/.test(linea)).length;
  const contador = join(tmpdir(), `seguir-plan-${session_id}.txt`);
  const veces = existsSync(contador) ? Number(readFileSync(contador, 'utf8')) || 0 : 0;

  if (pendientes > 0 && veces < TOPE) {
    writeFileSync(contador, String(veces + 1));
    console.log(
      JSON.stringify({
        decision: 'block',
        reason:
          `Quedan ${pendientes} pasos sin marcar en PLAN.md (continuación ${veces + 1} de ${TOPE}). ` +
          'Sigue con el siguiente: hazlo, pasa npm test y npm run build, márcalo "- [x]" y haz commit. ' +
          'Si uno no se puede hacer sin el usuario, márcalo "- [-]" con el motivo y pasa al siguiente.',
      }),
    );
  }
}
