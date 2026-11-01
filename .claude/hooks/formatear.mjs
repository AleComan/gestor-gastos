// Hook PostToolUse: formatea con Prettier el archivo que Claude acaba de editar.
// Nunca bloquea: si Prettier falla (por ejemplo, por un error de sintaxis), el archivo se queda como está.
import { execFileSync } from 'node:child_process';
import { dirname, extname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXTENSIONES = new Set(['.ts', '.tsx', '.js', '.mjs', '.css', '.html', '.json']);
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

let entrada = '';
for await (const trozo of process.stdin) entrada += trozo;

const archivo = JSON.parse(entrada).tool_input?.file_path;
if (archivo && EXTENSIONES.has(extname(archivo))) {
  const ruta = relative(raiz, resolve(archivo));
  if (!ruta.startsWith('..') && !isAbsolute(ruta)) {
    try {
      execFileSync(
        process.execPath,
        [
          join(raiz, 'node_modules', 'prettier', 'bin', 'prettier.cjs'),
          '--write',
          '--log-level=silent',
          ruta,
        ],
        { cwd: raiz, stdio: 'ignore' },
      );
    } catch {
      // El error de sintaxis ya lo señala el LSP.
    }
  }
}
