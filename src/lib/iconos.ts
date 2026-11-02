/** Iconos de categoría: un solo trazo cada uno, dibujados sobre una rejilla de 24. */
export const ICONOS = {
  carrito: { nombre: 'Carrito', trazo: 'M3 4h2l2.4 11h10.2L20 8H6 M9 20h.01 M17 20h.01' },
  cubiertos: { nombre: 'Cubiertos', trazo: 'M7 3v18 M4 3v5a3 3 0 0 0 6 0V3 M17 21V3c-2 1-3 4-3 8h3' },
  taza: {
    nombre: 'Taza',
    trazo: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M17 10h2a2 2 0 0 1 0 5h-2 M8 3v3 M12 3v3',
  },
  casa: { nombre: 'Casa', trazo: 'M4 11l8-7 8 7 M6 9.5V20h12V9.5 M10 20v-6h4v6' },
  bombilla: {
    nombre: 'Bombilla',
    trazo: 'M9 18h6 M10 21h4 M9 15a6 6 0 1 1 6 0c-.6.4-1 1-1 1.5V18h-4v-1.5c0-.5-.4-1.1-1-1.5z',
  },
  bus: { nombre: 'Autobús', trazo: 'M6 4h12a1 1 0 0 1 1 1v12H5V5a1 1 0 0 1 1-1z M5 11h14 M8 17v3 M16 17v3' },
  coche: {
    nombre: 'Coche',
    trazo: 'M4 16v-4l2-5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1l2 5v4z M4 12h16 M7 16v3 M17 16v3',
  },
  avion: { nombre: 'Avión', trazo: 'M3 13l18-8-6 16-3-7z M12 14l9-9' },
  entrada: {
    nombre: 'Entrada',
    trazo:
      'M3 8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.5a1.5 1.5 0 0 0 0 3V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a1.5 1.5 0 0 0 0-3z M14 7v10',
  },
  pantalla: { nombre: 'Pantalla', trazo: 'M4 5h16v11H4z M9 20h6 M12 16v4' },
  repetir: {
    nombre: 'Repetir',
    trazo: 'M4 11V9a3 3 0 0 1 3-3h13 M17 3l3 3-3 3 M20 13v2a3 3 0 0 1-3 3H4 M7 21l-3-3 3-3',
  },
  cruz: { nombre: 'Salud', trazo: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z' },
  camiseta: { nombre: 'Camiseta', trazo: 'M8 3 3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z' },
  tijeras: {
    nombre: 'Tijeras',
    trazo:
      'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8.5 7.5 20 19 M8.5 16.5 20 5',
  },
  regalo: {
    nombre: 'Regalo',
    trazo:
      'M4 10h16v3H4z M6 13v8h12v-8 M12 10v11 M12 10c-2-6-7-5-6-2 .5 1.5 3 2 6 2z M12 10c2-6 7-5 6-2-.5 1.5-3 2-6 2z',
  },
  libro: {
    nombre: 'Libro',
    trazo: 'M5 4h13a1 1 0 0 1 1 1v15H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z M4 18a2 2 0 0 1 2-2h13',
  },
  pesa: { nombre: 'Pesa', trazo: 'M3 10v4 M6 7v10 M18 7v10 M21 10v4 M6 12h12' },
  caja: { nombre: 'Caja', trazo: 'M4 8l8-4 8 4v9l-8 4-8-4z M4 8l8 4 8-4 M12 12v9' },
  etiqueta: { nombre: 'Etiqueta', trazo: 'M3 12V4h8l10 10-8 8z M8 8h.01' },
  maletin: { nombre: 'Maletín', trazo: 'M4 8h16v11H4z M9 8V5h6v3 M4 13h16' },
  movil: {
    nombre: 'Móvil',
    trazo: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M11 18h2',
  },
  billete: {
    nombre: 'Billete',
    trazo: 'M3 7h18v10H3z M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M6 10v4 M18 10v4',
  },
  devolver: { nombre: 'Devolver', trazo: 'M9 5 4 10l5 5 M4 10h10a5 5 0 0 1 0 10h-3' },
} as const;

export type ClaveIcono = keyof typeof ICONOS;

export const CLAVES_ICONO = Object.keys(ICONOS) as ClaveIcono[];

/** Las categorías antiguas guardan un emoji: se dibujan con su icono sin tocar la base de datos. */
const DESDE_EMOJI: Record<string, ClaveIcono> = {
  '🛒': 'carrito',
  '🍽': 'cubiertos',
  '☕': 'taza',
  '🏠': 'casa',
  '💡': 'bombilla',
  '🚌': 'bus',
  '🚗': 'coche',
  '✈': 'avion',
  '🎉': 'entrada',
  '🎬': 'entrada',
  '📺': 'pantalla',
  '🔁': 'repetir',
  '💊': 'cruz',
  '👕': 'camiseta',
  '💈': 'tijeras',
  '🎁': 'regalo',
  '📚': 'libro',
  '📦': 'caja',
  '🏷': 'etiqueta',
  '💼': 'maletin',
  '📲': 'movil',
  '📱': 'movil',
  '💰': 'billete',
  '↩': 'devolver',
};

/** La clave del icono que corresponde a lo guardado en `icono`; si no se reconoce, la etiqueta. */
export function claveIcono(valor: string): ClaveIcono {
  if (Object.hasOwn(ICONOS, valor)) return valor as ClaveIcono;
  const emoji = valor.replace(/️/g, '').trim();
  return Object.hasOwn(DESDE_EMOJI, emoji) ? DESDE_EMOJI[emoji] : 'etiqueta';
}
