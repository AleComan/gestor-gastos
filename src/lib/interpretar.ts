import { normalizar } from './historial';
import { parsearImporte } from './importes';
import type { Categoria } from './tipos';

/** Lo que se ha podido sacar de un texto libre (dictado, compartido o un enlace) para rellenar Apuntar. */
export interface Precarga {
  centimos: number | null;
  categoriaId: string | null;
  nota: string | null;
}

// Un número con miles opcionales y hasta dos decimales, y detrás quizá "€", "eur" o "euros".
const IMPORTE = /(\d+(?:\.\d{3})*)(?:[,.](\d{1,2}))?(?!\d)(\s*(?:€|eur(?:os?)?\b))?/gi;
// Céntimos sueltos: tras "euros" ("12 euros 50") o tras "con" ("12 con 50"). Solo valen dos cifras sueltas o la
// palabra "céntimos": así "12 € 21/11", "12 con 4 amigos" o "30 euros 2 cafés" no se leen como céntimos.
const CENTIMOS = String.raw`(?:(\d{1,2})\s*c[eé]ntimos?|(\d{2})(?![\d/:.,]))`;
const SUELTOS_TRAS_MONEDA = new RegExp(String.raw`^\s*(?:con\s+)?${CENTIMOS}`, 'i');
const SUELTOS_CON = new RegExp(String.raw`^\s+con\s+${CENTIMOS}`, 'i');

/** El importe de un texto, como "Has enviado 12,50 € a Pepe" o "12 euros con 50". Prefiere uno con "€" o "euros". */
export function importeEnTexto(texto: string): { centimos: number; trozo: string } | null {
  const candidatos = [...texto.matchAll(IMPORTE)].map((m) => {
    const [base, entera, decimales, moneda] = m;
    const despues = texto.slice(m.index + base.length);
    const sueltos = decimales ? null : (moneda ? SUELTOS_TRAS_MONEDA : SUELTOS_CON).exec(despues);
    // "12,5" son 12,50 €, pero "12 euros 5 céntimos" son 12,05 €.
    const cents = decimales?.padEnd(2, '0') ?? (sueltos?.[1] ?? sueltos?.[2])?.padStart(2, '0');
    const centimos = parsearImporte(`${entera.replace(/\./g, '')}${cents ? `,${cents}` : ''}`);
    const euroDelante = /€\s*$/.test(texto.slice(0, m.index));
    return {
      centimos,
      trozo: (base + (sueltos?.[0] ?? '')).trim(),
      conMoneda: Boolean(moneda) || euroDelante,
    };
  });
  const valido = candidatos.filter((c) => c.centimos);
  const elegido = valido.find((c) => c.conMoneda) ?? valido[0];
  return elegido ? { centimos: elegido.centimos!, trozo: elegido.trozo } : null;
}

/** La categoría nombrada en un texto: "un café" encuentra "Cafés". Si hay varias, la de nombre más largo. */
export function categoriaEnTexto(texto: string, categorias: Categoria[]): Categoria | null {
  const limpio = ` ${normalizar(texto).replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  const encontradas = categorias.filter((c) => {
    const nombre = normalizar(c.nombre).trim();
    if (nombre.length < 3) return false;
    return (
      limpio.includes(` ${nombre} `) || (nombre.endsWith('s') && limpio.includes(` ${nombre.slice(0, -1)} `))
    );
  });
  return encontradas.sort((a, b) => b.nombre.length - a.nombre.length)[0] ?? null;
}

/** Importe, categoría y lo que sobra como nota, de una frase dictada como "12,50 cena con Marta". */
export function interpretarTexto(texto: string, categorias: Categoria[]): Precarga {
  const importe = importeEnTexto(texto);
  const categoria = categoriaEnTexto(texto, categorias);
  const resto = (importe ? texto.replace(importe.trozo, ' ') : texto)
    .replace(/\s+/g, ' ')
    .replace(/^\s*(de|en|por)\s+/i, '')
    .trim();
  const sobra = resto && normalizar(resto) !== normalizar(categoria?.nombre ?? '');
  return {
    centimos: importe?.centimos ?? null,
    categoriaId: categoria?.id ?? null,
    nota: sobra ? `${resto[0].toUpperCase()}${resto.slice(1)}`.slice(0, 200) : null,
  };
}

/**
 * Lo que llega en la dirección al abrir la app: `?categoria=cafes&importe=2,40` (un enlace o una pegatina NFC)
 * o `?text=...` (algo compartido desde otra app). De lo compartido solo se usan el importe y la categoría.
 */
export function precargaDeEnlace(parametros: URLSearchParams, categorias: Categoria[]): Precarga | null {
  const nombre = parametros.get('categoria');
  const importe = parametros.get('importe');
  const compartido = [parametros.get('title'), parametros.get('text')].filter(Boolean).join(' ');
  if (!nombre && !importe && !compartido) return null;
  const deCompartido = compartido ? interpretarTexto(compartido, categorias) : null;
  return {
    centimos: (importe ? parsearImporte(importe) : null) ?? deCompartido?.centimos ?? null,
    categoriaId:
      (nombre ? categoriaEnTexto(nombre, categorias)?.id : null) ?? deCompartido?.categoriaId ?? null,
    nota: null,
  };
}
