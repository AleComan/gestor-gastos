import { centimosATexto } from './importes';
import type { Categoria, Movimiento, Subcategoria } from './tipos';

function celda(valor: string): string {
  // Evita que Excel interprete como fórmula un texto escrito a mano.
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}

/** Con ";" y coma decimal, que es lo que espera Excel en español. */
export function generarCsv(
  movimientos: Movimiento[],
  categorias: Categoria[],
  subcategorias: Subcategoria[] = [],
): string {
  const nombres = new Map(categorias.map((c) => [c.id, c.nombre]));
  const nombresSub = new Map(subcategorias.map((s) => [s.id, s.nombre]));
  const filas = movimientos.map((m) =>
    [
      m.fecha,
      m.tipo,
      celda(nombres.get(m.categoria_id) ?? ''),
      centimosATexto(m.importe_centimos),
      m.pagado_centimos === null ? '' : centimosATexto(m.pagado_centimos),
      celda(m.descripcion ?? ''),
      m.tipo_gasto ?? '',
      celda(nombresSub.get(m.subcategoria_id ?? '') ?? ''),
    ].join(';'),
  );
  return ['fecha;tipo;categoria;importe;pagado;descripcion;tipo_gasto;subcategoria', ...filas].join('\r\n');
}
