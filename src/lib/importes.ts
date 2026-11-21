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
  // Tras un 0 no hay miles: "0,125" son tres decimales, no 125 €.
  if (!/^\d+([.,]\d{3})*$/.test(entera) || /^0[.,]/.test(entera)) return null;

  const centimos = Number(entera.replace(/[.,]/g, '')) * 100 + Number(decimales.padEnd(2, '0'));
  return centimos <= MAX_CENTIMOS ? centimos : null;
}

/** Tu parte de un pago a partes iguales, redondeada al céntimo: 10,00 € entre 3 son 3,33 €. */
export function parteEntre(centimos: number, personas: number): number {
  return Math.round(centimos / personas);
}

/** Céntimos a texto editable sin símbolo: 1250 -> "12,50". */
export function centimosATexto(centimos: number): string {
  const signo = centimos < 0 ? '-' : '';
  const abs = Math.abs(centimos);
  return `${signo}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

const MAX_CIFRAS_ENTERAS = 7;

/** Aplica una tecla del teclado numérico ("0"-"9", "," o "borrar") al importe escrito. Con dos decimales el importe está completo: otra cifra o la coma empiezan uno nuevo. */
export function teclearImporte(texto: string, tecla: string): string {
  if (tecla === 'borrar') return texto.slice(0, -1);
  const [entera, decimales] = texto.split(',');
  if (decimales?.length === 2) return tecla === ',' ? '0,' : tecla;
  if (tecla === ',') return decimales === undefined ? `${entera || '0'},` : texto;
  if (decimales !== undefined) return texto + tecla;
  if (entera === '0') return tecla;
  return entera.length < MAX_CIFRAS_ENTERAS ? texto + tecla : texto;
}

/** El importe escrito tal como se lee, con los miles separados: "1250,5" -> "1.250,5". */
export function importeParaVer(texto: string): string {
  const [entera, ...resto] = texto.split(',');
  return [entera.replace(/\B(?=(\d{3})+$)/g, '.'), ...resto].join(',');
}

// Por defecto, en es-ES no se separan los miles hasta las cinco cifras: "1850,00 €" pero "12.500,00 €".
const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });

export function formatearEuros(centimos: number): string {
  return formato.format(centimos / 100);
}

const formatoRedondo = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
  // El euro pide dos decimales por defecto: sin el mínimo a 0, algunos navegadores lanzan un error.
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Para cifras aproximadas, sin céntimos: 124000 -> "1.240 €". */
export function formatearEurosRedondo(centimos: number): string {
  return formatoRedondo.format(centimos / 100);
}
