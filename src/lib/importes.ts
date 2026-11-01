const MAX_CENTIMOS = 2_147_483_647;

/** Convierte texto como "2,50", "12" o "1.234,56" a céntimos. Devuelve null si no es válido. */
export function parsearImporte(texto: string): number | null {
  const limpio = texto.trim().replace(/\s|€/g, '');
  if (!/^\d[\d.,]*$/.test(limpio)) return null;

  const ultimo = Math.max(limpio.lastIndexOf(','), limpio.lastIndexOf('.'));
  let entera = limpio;
  let decimales = '';
  // Con tres cifras detrás, el separador es de miles: "1.234" son 1234 €.
  if (ultimo !== -1 && limpio.length - ultimo - 1 !== 3) {
    entera = limpio.slice(0, ultimo);
    decimales = limpio.slice(ultimo + 1);
    // El separador decimal no puede ser también el de miles: "1,234,5" es ambiguo.
    if (entera.includes(limpio[ultimo])) return null;
  }
  if (decimales.length > 2 || /[.,]/.test(decimales)) return null;
  if (!/^\d+([.,]\d{3})*$/.test(entera)) return null;

  const centimos = Number(entera.replace(/[.,]/g, '')) * 100 + Number(decimales.padEnd(2, '0'));
  return centimos <= MAX_CENTIMOS ? centimos : null;
}

/** Céntimos a texto editable sin símbolo: 1250 -> "12,50". */
export function centimosATexto(centimos: number): string {
  const signo = centimos < 0 ? '-' : '';
  const abs = Math.abs(centimos);
  return `${signo}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

// Por defecto, en es-ES no se separan los miles hasta las cinco cifras: "1850,00 €" pero "12.500,00 €".
const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });

export function formatearEuros(centimos: number): string {
  return formato.format(centimos / 100);
}
