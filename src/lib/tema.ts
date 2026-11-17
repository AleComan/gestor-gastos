import { escribir, leer } from './cola';

// index.html también la lee, antes de pintar.
const CLAVE_TEMA = 'libreta.tema';

export interface Tema {
  modo: 'sistema' | 'claro' | 'oscuro';
  /** Un id de PALETAS. */
  paleta: string;
  /** Una pareja gasto-ingreso de src/estilos.css. */
  boligrafos:
    | 'rojo-azul'
    | 'rojo-verde'
    | 'rojo-turquesa'
    | 'naranja-azul'
    | 'naranja-violeta'
    | 'fucsia-verde'
    | 'fucsia-turquesa'
    | 'sepia-azul'
    | 'sepia-turquesa';
  letra: 'normal' | 'grande' | 'enorme';
  esquinas: 'rectas' | 'suaves' | 'redondas';
  /** Animaciones activadas o desactivadas; sin elegir, lo que diga el sistema. */
  movimiento: 'sistema' | 'normal' | 'reducido';
}

export const TEMA_INICIAL: Tema = {
  modo: 'sistema',
  paleta: 'verde',
  boligrafos: 'rojo-azul',
  letra: 'normal',
  esquinas: 'suaves',
  movimiento: 'sistema',
};

/** Todas contrastan al menos 7:1 con el papel, para que las pestañas apagadas se lean sobre la tapa. Cada una tiene su icono en public/. Van por tono: verdes, cálidos, morados y neutros. */
export const PALETAS = [
  { id: 'verde', nombre: 'Verde', color: '#1f4a3c' },
  { id: 'oliva', nombre: 'Oliva', color: '#464a1f' },
  { id: 'cafe', nombre: 'Café', color: '#4d3526' },
  { id: 'rosa', nombre: 'Rosa', color: '#8a2f55' },
  { id: 'ciruela', nombre: 'Ciruela', color: '#4f2a4a' },
  { id: 'violeta', nombre: 'Violeta', color: '#4a2c6a' },
  { id: 'indigo', nombre: 'Índigo', color: '#34306e' },
  { id: 'grafito', nombre: 'Grafito', color: '#2e3439' },
  { id: 'negro', nombre: 'Negro', color: '#1e1e20' },
];

type Hsl = [h: number, s: number, l: number];

function aHsl(hex: string): Hsl {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function aHex([h, s, l]: Hsl): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.round((v + m) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre dos colores #rrggbb, de 1 a 21. */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Los ms que tarda el círculo del tema en llegar a `distancia` de donde se tocó, con su borde difuminado a medias.
 * Sigue a `revelar` en src/estilos.css: 600 ms con cubic-bezier(0.65, 0, 0.35, 1) hasta `radio` más el borde de 72 px.
 */
export function msHastaElCirculo(distancia: number, radio: number): number {
  const borde = 72;
  const avance = Math.min(1, Math.max(0, (distancia + borde / 2) / (radio + borde)));
  const bezier = (a: number, b: number, s: number) =>
    3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
  // La curva da el avance según el tiempo: se busca al revés, el tiempo en que llega a ese avance.
  let desde = 0;
  let hasta = 1;
  for (let i = 0; i < 30; i++) {
    const s = (desde + hasta) / 2;
    if (bezier(0, 1, s) < avance) desde = s;
    else hasta = s;
  }
  return bezier(0.65, 0.35, desde) * 600;
}

export function nombreDelTema(tema: Tema): string {
  const color = PALETAS.find((p) => p.id === tema.paleta)?.nombre ?? PALETAS[0].nombre;
  const modo = { sistema: 'tema del sistema', claro: 'tema claro', oscuro: 'tema oscuro' }[tema.modo];
  return `${color}, ${modo}`;
}

export function tapaDe(tema: Tema): string {
  return (PALETAS.find((p) => p.id === tema.paleta) ?? PALETAS[0]).color;
}

// La pizarra de la paleta verde, igual que en src/estilos.css: las demás giran su tono y bajan su saturación si la tapa es más gris.
const PIZARRA: Record<string, string> = {
  '--papel': '#12211b',
  '--hoja': '#1a2d26',
  '--tapa': '#0b1b16',
  '--apagado': '#a8bdb1',
  '--lapiz': '#a5b6ab',
  '--renglon': '#2b4036',
  '--pista': '#25372f',
  '--linea-tapa': '#416251',
  '--accion': '#c8e4d9',
};

/** Las variables de color de cada modo; las demás salen de src/estilos.css. */
export function coloresDelTema(tema: Tema): {
  claro: Record<string, string>;
  oscuro: Record<string, string>;
} {
  const tapa = tapaDe(tema);
  const [h, s] = aHsl(tapa);
  const [hVerde, sVerde] = aHsl(PALETAS[0].color);
  const viveza = Math.min(1, s / sVerde);

  let apagado = aHex([h, 0.15 * viveza, 0.8]);
  for (let luz = 0.8; contraste(apagado, tapa) < 4.5 && luz < 1;) {
    luz = Math.min(1, luz + 0.01);
    apagado = aHex([h, 0.15 * viveza, luz]);
  }
  const suave = (hex: string) =>
    `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, 0.14)`;

  const oscuro = Object.fromEntries(
    Object.entries(PIZARRA).map(([variable, valor]) => {
      const [hv, sv, lv] = aHsl(valor);
      return [variable, aHex([(hv + h - hVerde + 360) % 360, sv * viveza, lv])];
    }),
  );

  return {
    claro: {
      '--tapa': tapa,
      '--linea-tapa': tapa,
      '--accion': tapa,
      '--foco': tapa,
      '--apagado': apagado,
      '--accion-suave': suave(tapa),
    },
    oscuro: {
      ...oscuro,
      '--foco': oscuro['--accion'],
      '--sobre-accion': oscuro['--papel'],
      '--accion-suave': suave(oscuro['--accion']),
    },
  };
}

function iconoSvg(tapa: string): string {
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${tapa}"/><rect x="26" y="20" width="48" height="60" rx="3" fill="#f4f1e8"/><rect x="34" y="34" width="32" height="4" rx="2" fill="#1a2320"/><rect x="34" y="46" width="32" height="4" rx="2" fill="#1a2320"/><rect x="34" y="58" width="20" height="4" rx="2" fill="#b3261e"/></svg>`,
    )
  );
}

/** iOS no lee SVG para la pantalla de inicio: cada paleta tiene su PNG. */
function iconoInicio(paleta: string): string {
  return `/apple-touch-icon${paleta === 'verde' ? '' : '-' + paleta}.png`;
}

export function leerTema(): Tema {
  const { aplicado: _, ...guardado } = leer<Partial<Tema> & { aplicado?: unknown }>(CLAVE_TEMA, {});
  const tema = { ...TEMA_INICIAL, ...guardado };
  // Quien eligió un color propio, que ya no existe, vuelve a la paleta inicial.
  return PALETAS.some((p) => p.id === tema.paleta) ? tema : { ...tema, paleta: TEMA_INICIAL.paleta };
}

/** Guarda también lo ya calculado, para que index.html lo pinte sin esperar a la app. */
export function guardarTema(tema: Tema): void {
  escribir(CLAVE_TEMA, {
    ...tema,
    aplicado: { ...coloresDelTema(tema), favicon: iconoSvg(tapaDe(tema)), inicio: iconoInicio(tema.paleta) },
  });
  window.dispatchEvent(new Event('tema'));
}
