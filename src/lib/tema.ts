import { escribir, leer } from './cola';

// index.html también la lee, antes de pintar.
const CLAVE_TEMA = 'libreta.tema';

export interface Tema {
  modo: 'sistema' | 'claro' | 'oscuro';
  /** Un id de PALETAS o 'propio', que usa `color`. */
  paleta: string;
  color: string;
  fondo: 'calido' | 'neutro' | 'puro';
  boligrafos: 'rojo-azul' | 'rojo-verde' | 'naranja-azul';
  letra: 'normal' | 'grande' | 'enorme';
  trazo: 'mano' | 'recta';
  esquinas: 'rectas' | 'suaves' | 'redondas';
  movimiento: 'sistema' | 'reducido';
}

export const TEMA_INICIAL: Tema = {
  modo: 'sistema',
  paleta: 'verde',
  color: '#5b3f8c',
  fondo: 'calido',
  boligrafos: 'rojo-azul',
  letra: 'normal',
  trazo: 'mano',
  esquinas: 'suaves',
  movimiento: 'sistema',
};

/** Todas contrastan al menos 7:1 con el papel, así `tapaLegible` las deja tal cual y casan con su icono en public/. */
export const PALETAS = [
  { id: 'verde', nombre: 'Verde', color: '#1f4a3c' },
  { id: 'oliva', nombre: 'Oliva', color: '#464a1f' },
  { id: 'petroleo', nombre: 'Petróleo', color: '#1b4650' },
  { id: 'indigo', nombre: 'Índigo', color: '#34306e' },
  { id: 'violeta', nombre: 'Violeta', color: '#4a2c6a' },
  { id: 'ciruela', nombre: 'Ciruela', color: '#4f2a4a' },
  { id: 'cafe', nombre: 'Café', color: '#4d3526' },
  { id: 'grafito', nombre: 'Grafito', color: '#2e3439' },
  { id: 'negro', nombre: 'Negro', color: '#1e1e20' },
];

const CREMA = '#f4f1e8';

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

/** 7:1 con el papel, no 4,5: con menos, las pestañas apagadas no se leerían sobre la tapa. */
export function tapaLegible(hex: string): string {
  const color = hex.toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(color)) return PALETAS[0].color;
  const [h, s, l] = aHsl(color);
  let actual = color;
  for (let luz = l; contraste(actual, CREMA) < 7 && luz > 0;) {
    luz = Math.max(0, luz - 0.01);
    actual = aHex([h, s, luz]);
  }
  return actual;
}

export function nombreDelTema(tema: Tema): string {
  const color = PALETAS.find((p) => p.id === tema.paleta)?.nombre ?? 'Color propio';
  const modo = { sistema: 'tema del sistema', claro: 'tema claro', oscuro: 'tema oscuro' }[tema.modo];
  return `${color}, ${modo}`;
}

export function tapaDe(tema: Tema): string {
  if (tema.paleta === 'propio') return tapaLegible(tema.color);
  return (PALETAS.find((p) => p.id === tema.paleta) ?? PALETAS[0]).color;
}

const CLAROS: Record<Tema['fondo'], Record<string, string>> = {
  calido: {
    '--papel': '#f4f1e8',
    '--hoja': '#fbf9f2',
    '--renglon': '#d8d4c6',
    '--pista': '#e4e0d3',
    '--tinta': '#1a2320',
    '--lapiz': '#565f59',
  },
  neutro: {
    '--papel': '#eef0f1',
    '--hoja': '#f8f9fa',
    '--renglon': '#d5d9dc',
    '--pista': '#e2e5e8',
    '--tinta': '#1b1f22',
    '--lapiz': '#575d63',
  },
  puro: {
    '--papel': '#ffffff',
    '--hoja': '#f4f4f3',
    '--renglon': '#dcdcda',
    '--pista': '#ebebea',
    '--tinta': '#1a1a1a',
    '--lapiz': '#5c5c5c',
  },
};

// La pizarra de la paleta verde: las demás giran su tono y bajan su saturación si la tapa es más gris.
const PIZARRA: Record<string, string> = {
  '--papel': '#141c19',
  '--hoja': '#1c2622',
  '--tapa': '#0c1311',
  '--apagado': '#a8b4ad',
  '--lapiz': '#a8b0a8',
  '--renglon': '#2e3a34',
  '--pista': '#28332e',
  '--linea-tapa': '#46574e',
};

const OSCUROS: Record<Exclude<Tema['fondo'], 'calido'>, Record<string, string>> = {
  neutro: {
    '--papel': '#17181a',
    '--hoja': '#202225',
    '--tapa': '#0e0f10',
    '--apagado': '#aab0b5',
    '--lapiz': '#a9adb1',
    '--renglon': '#33363a',
    '--pista': '#2b2e31',
    '--linea-tapa': '#4b4f54',
  },
  puro: {
    '--papel': '#000000',
    '--hoja': '#121212',
    '--tapa': '#000000',
    '--apagado': '#a6a6a6',
    '--lapiz': '#a6a6a6',
    '--renglon': '#262626',
    '--pista': '#1f1f1f',
    '--linea-tapa': '#3a3a3a',
  },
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
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(tapa.slice(i, i + 2), 16));

  const oscuro =
    tema.fondo === 'calido'
      ? Object.fromEntries(
          Object.entries(PIZARRA).map(([variable, valor]) => {
            const [hv, sv, lv] = aHsl(valor);
            return [variable, aHex([(hv + h - hVerde + 360) % 360, sv * viveza, lv])];
          }),
        )
      : OSCUROS[tema.fondo];

  return {
    claro: {
      ...(CLAROS[tema.fondo] ?? CLAROS.calido),
      '--tapa': tapa,
      '--linea-tapa': tapa,
      '--accion': tapa,
      '--foco': tapa,
      '--apagado': apagado,
      '--accion-suave': `rgba(${r}, ${g}, ${b}, 0.14)`,
    },
    oscuro: oscuro ?? OSCUROS.neutro,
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

/** iOS no lee SVG para la pantalla de inicio: las paletas tienen su PNG y el color propio se dibuja aquí. */
function iconoInicio(tema: Tema, tapa: string): string {
  const paleta = PALETAS.find((p) => p.id === tema.paleta);
  if (paleta) return `/apple-touch-icon${paleta.id === 'verde' ? '' : '-' + paleta.id}.png`;
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 180;
  const ctx = lienzo.getContext('2d');
  if (!ctx) return '/apple-touch-icon.png';
  const k = 1.8;
  const caja = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x * k, y * k, w * k, h * k, (Math.min(w, h) / 2) * k);
    ctx.fill();
  };
  ctx.fillStyle = tapa;
  ctx.fillRect(0, 0, 180, 180);
  ctx.fillStyle = CREMA;
  ctx.beginPath();
  ctx.roundRect(26 * k, 20 * k, 48 * k, 60 * k, 3 * k);
  ctx.fill();
  caja(34, 34, 32, 4, '#1a2320');
  caja(34, 46, 32, 4, '#1a2320');
  caja(34, 58, 20, 4, '#b3261e');
  return lienzo.toDataURL('image/png');
}

export function leerTema(): Tema {
  const { aplicado: _, ...guardado } = leer<Partial<Tema> & { aplicado?: unknown }>(CLAVE_TEMA, {});
  return { ...TEMA_INICIAL, ...guardado };
}

/** Guarda también lo ya calculado, para que index.html lo pinte sin esperar a la app. */
export function guardarTema(tema: Tema): void {
  const tapa = tapaDe(tema);
  escribir(CLAVE_TEMA, {
    ...tema,
    aplicado: { ...coloresDelTema(tema), favicon: iconoSvg(tapa), inicio: iconoInicio(tema, tapa) },
  });
  window.dispatchEvent(new Event('tema'));
}
