import { describe, expect, it, vi } from 'vitest';
import {
  corregirEnCola,
  crearId,
  describirApunte,
  etiquetasCola,
  fusionarCola,
  guardarCola,
  guardarDatos,
  guardarRejilla,
  leerCola,
  leerDatos,
  leerRejilla,
  olvidarDatos,
  usarUsuario,
} from './cola';
import { generarCsv } from './csv';
import { esSinConexion, mensajeError, mensajeRegistro } from './errores';
import {
  diaAnterior,
  diaCorto,
  diasDelMes,
  fechaCorta,
  hoy,
  mesCorto,
  mesDe,
  mesEnFrase,
  nombreMes,
  paginasEntre,
  sumarMeses,
} from './fechas';
import { agruparPorDia, filtrarHistorial, unirConTodos } from './historial';
import { claveIcono } from './iconos';
import {
  centimosATexto,
  formatearEuros,
  formatearEurosRedondo,
  importeParaVer,
  parsearImporte,
  parteEntre,
  teclearImporte,
} from './importes';
import {
  diaTrasEditar,
  fechaEnMes,
  movimientosDeRegla,
  ocurrenciasPendientes,
  sugerirRecurrentes,
} from './recurrentes';
import { importeEnTexto, interpretarTexto, precargaDeEnlace } from './interpretar';
import { leerCopia } from './copia';
import { estadoPosicion, evolucionPatrimonio, fechaValor, patrimonio } from './patrimonio';
import {
  ayerSinApuntar,
  calendarioMes,
  categoriasFrecuentes,
  cierreMes,
  evolucion,
  finVentana,
  gastosMesAnterior,
  gastosPorCategoria,
  categoriaPorImporte,
  huecosRejilla,
  importesHabituales,
  ordenarCategorias,
  porEncimaDeLoNormal,
  previsionMes,
  reparto503020,
  resumenAnual,
  techoEje,
  textoPorcentaje,
  topesDelMes,
  totalesMes,
} from './resumen';
import { type Categoria, type Movimiento, type Operacion, tipoGastoAlElegir } from './tipos';
import {
  coloresDelTema,
  contraste,
  guardarTema,
  leerTema,
  msHastaElCirculo,
  PALETAS,
  TEMA_INICIAL,
} from './tema';

const comida: Categoria = {
  id: 'c1',
  nombre: 'Restaurantes',
  tipo: 'gasto',
  icono: '🍽️',
  tipo_gasto_defecto: null,
  tope_centimos: null,
};
const super_: Categoria = {
  id: 'c2',
  nombre: 'Supermercado',
  tipo: 'gasto',
  icono: '🛒',
  tipo_gasto_defecto: null,
  tope_centimos: null,
};
const nomina: Categoria = {
  id: 'c3',
  nombre: 'Nómina',
  tipo: 'ingreso',
  icono: '💼',
  tipo_gasto_defecto: null,
  tope_centimos: null,
};

function mov(p: Partial<Movimiento>): Movimiento {
  return {
    id: 'm',
    tipo: 'gasto',
    categoria_id: 'c1',
    importe_centimos: 100,
    pagado_centimos: null,
    fecha: '2026-11-05',
    descripcion: null,
    tipo_gasto: null,
    subcategoria_id: null,
    recurrente_id: null,
    ...p,
  };
}

describe('parsearImporte', () => {
  it.each([
    ['2,50', 250],
    ['2.50', 250],
    ['12', 1200],
    ['12,5', 1250],
    ['0,07', 7],
    ['1.234', 123400],
    ['1.234.567', 123456700],
    ['12,', 1200],
    ['1.234,56', 123456],
    ['1,234.56', 123456],
    [' 3,20 € ', 320],
    ['19,99', 1999],
    ['0', 0],
  ])('%s -> %i', (texto, esperado) => {
    expect(parsearImporte(texto)).toBe(esperado);
  });

  it.each(['', 'abc', '-5', '1,234,5', '1.2.3', '99999999999', ',5', '0,125', '0.500'])(
    'rechaza %j',
    (texto) => {
      expect(parsearImporte(texto)).toBeNull();
    },
  );

  it('no arrastra errores de coma flotante', () => {
    expect(parsearImporte('1,10')).toBe(110);
    expect(parsearImporte('4,35')).toBe(435);
  });
});

describe('cola de movimientos', () => {
  it('crea ids que Postgres acepta como uuid y que no se repiten', () => {
    expect(crearId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(crearId()).not.toBe(crearId());
  });

  it('añade lo pendiente una sola vez y respeta el orden por fecha', () => {
    const cargados = [mov({ id: 'a', fecha: '2026-11-03' }), mov({ id: 'b', fecha: '2026-11-01' })];
    const cola = [
      mov({ id: 'a', fecha: '2026-11-03' }),
      mov({ id: 'c', fecha: '2026-11-02' }),
      mov({ id: 'd', fecha: '2026-11-03' }),
    ];
    expect(fusionarCola(cargados, cola).map((m) => m.id)).toEqual(['d', 'a', 'c', 'b']);
  });

  it('muestra la versión corregida de la cola aunque ya esté cargado', () => {
    const { id: _, recurrente_id: __, ...datos } = mov({ importe_centimos: 700 });
    const cola = corregirEnCola([mov({ id: 'a', importe_centimos: 7000 })], 'a', datos);
    const fusion = fusionarCola([mov({ id: 'a', importe_centimos: 7000 })], cola);
    expect(fusion).toHaveLength(1);
    expect(fusion[0]).toMatchObject({ id: 'a', importe_centimos: 700 });
  });

  it('esconde lo borrado sin red aunque siga cargado', () => {
    const cargados = [mov({ id: 'a' }), mov({ id: 'b' })];
    const fusion = fusionarCola(cargados, [{ ...mov({ id: 'a' }), borrado: true }]);
    expect(fusion.map((m) => m.id)).toEqual(['b']);
  });

  it('solo corrige el movimiento indicado y conserva su id', () => {
    const cola = [mov({ id: 'a', importe_centimos: 100 }), mov({ id: 'b', importe_centimos: 200 })];
    const { id: _, recurrente_id: __, ...datos } = mov({ importe_centimos: 999 });
    const nueva = corregirEnCola(cola, 'b', datos);
    expect(nueva.map((m) => [m.id, m.importe_centimos])).toEqual([
      ['a', 100],
      ['b', 999],
    ]);
  });

  it('distingue lo que espera de lo que el servidor ha rechazado', () => {
    const etiquetas = etiquetasCola([mov({ id: 'a' }), mov({ id: 'b' })], ['b', 'ya-no-esta'], true);
    expect(etiquetas.get('a')).toBe('En el móvil');
    expect(etiquetas.get('b')).toBe('No se ha podido subir');
    expect(etiquetas.has('ya-no-esta')).toBe(false);
  });

  it('con conexión solo cuenta lo rechazado', () => {
    const etiquetas = etiquetasCola([mov({ id: 'a' }), mov({ id: 'b' })], ['b'], false);
    expect(etiquetas.has('a')).toBe(false);
    expect(etiquetas.get('b')).toBe('No se ha podido subir');
  });

  it('reconoce el fallo de red y no otros errores', () => {
    const red = new Error(mensajeError({ message: 'TypeError: Failed to fetch' }));
    expect(esSinConexion(red)).toBe(true);
    expect(esSinConexion(new Error('permission denied'))).toBe(false);
  });
});

describe('teclearImporte', () => {
  const teclear = (teclas: string[], inicio = '') => teclas.reduce(teclearImporte, inicio);

  it('escribe cifras y decimales', () => {
    expect(teclear(['1', '2', ',', '5'])).toBe('12,5');
    expect(parsearImporte(teclear(['1', '2', ',', '5']))).toBe(1250);
  });

  it('no admite una segunda coma', () => {
    expect(teclear(['1', ',', ','])).toBe('1,');
    expect(teclear([','], '1,2')).toBe('1,2');
  });

  it('con dos decimales, otra cifra o la coma empiezan un importe nuevo', () => {
    expect(teclear(['1', ',', '2', '3', '4'])).toBe('4');
    expect(teclear(['5'], '7,00')).toBe('5');
    expect(teclear([','], '7,00')).toBe('0,');
  });

  it('con dos decimales, borrar corrige el importe que había', () => {
    expect(teclear(['borrar'], '7,00')).toBe('7,0');
    expect(teclear(['borrar', '5'], '7,00')).toBe('7,05');
  });

  it('pone el cero delante de una coma inicial y no acumula ceros', () => {
    expect(teclear([','])).toBe('0,');
    expect(teclear(['0', '0', '7'])).toBe('7');
    expect(parsearImporte(teclear([',', '5']))).toBe(50);
  });

  it('limita las cifras enteras y siempre da un importe válido', () => {
    const largo = teclear(['9', '9', '9', '9', '9', '9', '9', '9', '9']);
    expect(largo).toBe('9999999');
    expect(parsearImporte(teclear([',', '9', '9'], largo))).toBe(999999999);
  });

  it('borra de una en una', () => {
    expect(teclear(['borrar'], '12,5')).toBe('12,');
    expect(teclear(['borrar'], '')).toBe('');
  });
});

describe('importeParaVer', () => {
  it('separa los miles sin tocar los decimales', () => {
    expect(importeParaVer('1250,5')).toBe('1.250,5');
    expect(importeParaVer('1234567')).toBe('1.234.567');
    expect(importeParaVer('999,')).toBe('999,');
    expect(parsearImporte(importeParaVer('1250,5'))).toBe(125050);
  });
});

describe('claveIcono', () => {
  it('reconoce una clave del catálogo', () => {
    expect(claveIcono('carrito')).toBe('carrito');
  });

  it('traduce los emojis antiguos, con o sin selector de variación', () => {
    expect(claveIcono('🛒')).toBe('carrito');
    expect(claveIcono('🍽️')).toBe('cubiertos');
    expect(claveIcono('🍽')).toBe('cubiertos');
    expect(claveIcono('↩️')).toBe('devolver');
  });

  it('usa la etiqueta si no lo reconoce', () => {
    expect(claveIcono('🦄')).toBe('etiqueta');
    expect(claveIcono('')).toBe('etiqueta');
    expect(claveIcono('constructor')).toBe('etiqueta');
  });
});

describe('centimosATexto', () => {
  it('rellena los decimales', () => {
    expect(centimosATexto(1205)).toBe('12,05');
    expect(centimosATexto(0)).toBe('0,00');
    expect(centimosATexto(-250)).toBe('-2,50');
  });
});

describe('formatearEuros', () => {
  it('separa los miles también con cuatro cifras', () => {
    expect(formatearEuros(185000).replace(/\s/g, ' ')).toBe('1.850,00 €');
    expect(formatearEuros(99999).replace(/\s/g, ' ')).toBe('999,99 €');
  });
});

describe('mensajeError', () => {
  it('traduce los códigos conocidos y los fallos de red', () => {
    expect(mensajeError({ code: '23505', message: 'duplicate' })).toContain('Ya existe');
    expect(mensajeError({ code: '23503', message: 'foreign key' })).toContain('no se puede borrar');
    expect(mensajeError({ message: 'TypeError: Failed to fetch' })).toContain('Sin conexión');
    expect(mensajeError({ message: 'TypeError: Load failed' })).toContain('Sin conexión');
  });

  it('deja el resto como está', () => {
    expect(mensajeError({ message: 'Otro error' })).toBe('Otro error');
  });
});

describe('diaCorto', () => {
  it('nombra hoy y ayer, también al cruzar de mes', () => {
    expect(diaCorto('2026-11-01', '2026-11-01')).toBe('Hoy');
    expect(diaCorto('2026-10-31', '2026-11-01')).toBe('Ayer');
  });

  it('usa el día de la semana y su número en el resto', () => {
    expect(diaCorto('2026-10-30', '2026-11-01')).toBe('Vie 30');
    expect(diaCorto('2026-11-02', '2026-11-01')).toBe('Lun 2');
  });
});

describe('filtrarHistorial', () => {
  const base = {
    mes: '2026-11',
    categoriaId: null,
    busqueda: '',
    categorias: [comida, super_, nomina],
    subcategorias: [{ id: 's1', categoria_id: 'c2', nombre: 'Mercadona' }],
  };
  const lista = [
    mov({ id: 'a', categoria_id: 'c1', descripcion: 'Café con Marta', importe_centimos: 1250 }),
    mov({ id: 'b', categoria_id: 'c2', subcategoria_id: 's1', importe_centimos: 300 }),
    mov({ id: 'c', categoria_id: 'c2', fecha: '2026-10-05' }),
  ];
  const ids = (cambios: object) => filtrarHistorial(lista, { ...base, ...cambios }).map((m) => m.id);

  it('se queda con el mes pedido', () => {
    expect(ids({})).toEqual(['a', 'b']);
  });

  it('filtra por categoría', () => {
    expect(ids({ categoriaId: 'c2' })).toEqual(['b']);
  });

  it('busca sin distinguir mayúsculas ni acentos', () => {
    expect(ids({ busqueda: 'CAFE' })).toEqual(['a']);
    expect(ids({ busqueda: ' mercadona ' })).toEqual(['b']);
    expect(ids({ busqueda: 'restaurantes' })).toEqual(['a']);
    expect(ids({ busqueda: '12,50' })).toEqual(['a']);
    expect(ids({ busqueda: 'nada' })).toEqual([]);
  });
});

describe('agruparPorDia', () => {
  it('agrupa conservando el orden y suma solo la parte del usuario en gastos', () => {
    const dias = agruparPorDia([
      mov({ id: 'a', fecha: '2026-11-02', importe_centimos: 500, pagado_centimos: 1000 }),
      mov({ id: 'b', fecha: '2026-11-02', tipo: 'ingreso', importe_centimos: 9000 }),
      mov({ id: 'c', fecha: '2026-11-01', importe_centimos: 200 }),
    ]);
    expect(dias.map((d) => [d.fecha, d.gastos, d.movimientos.length])).toEqual([
      ['2026-11-02', 500, 2],
      ['2026-11-01', 200, 1],
    ]);
  });
});

describe('fechaCorta', () => {
  it('quita el punto de la abreviatura', () => {
    expect(fechaCorta('2026-12-01')).toBe('1 dic');
  });
});

describe('textoPorcentaje', () => {
  it('redondea y no muestra 0 % para gastos pequeños', () => {
    expect(textoPorcentaje(1, 3)).toBe('33 %');
    expect(textoPorcentaje(1, 1000)).toBe('<1 %');
    expect(textoPorcentaje(5, 5)).toBe('100 %');
  });

  it('sirve también sobre los ingresos, incluso si el gasto los supera', () => {
    expect(textoPorcentaje(30000, 200000)).toBe('15 %');
    expect(textoPorcentaje(250000, 200000)).toBe('125 %');
  });
});

describe('diaTrasEditar', () => {
  it('conserva el día 31 si no se toca la fecha', () => {
    expect(diaTrasEditar({ proxima: '2027-02-28', dia_del_mes: 31 }, '2027-02-28')).toBe(31);
  });

  it('usa el día de la fecha nueva si se cambia', () => {
    expect(diaTrasEditar({ proxima: '2027-02-28', dia_del_mes: 31 }, '2027-03-15')).toBe(15);
  });
});

describe('fechas', () => {
  it('cruza años al sumar meses', () => {
    expect(sumarMeses('2026-01', -1)).toBe('2025-12');
    expect(sumarMeses('2026-12', 1)).toBe('2027-01');
    expect(sumarMeses('2026-11', -5)).toBe('2026-06');
  });

  it('pasa una página por mes, y salta meses si son muchos', () => {
    expect(paginasEntre('2026-09', '2026-11')).toEqual(['2026-10', '2026-11']);
    expect(paginasEntre('2027-01', '2026-11')).toEqual(['2026-12', '2026-11']);
    expect(paginasEntre('2026-11', '2026-11')).toEqual([]);
    const lejos = paginasEntre('2024-11', '2026-11');
    expect(lejos).toHaveLength(6);
    expect(lejos.at(-1)).toBe('2026-11');
    expect(new Set(lejos).size).toBe(6);
  });

  it('da el mes de una fecha y su nombre en español', () => {
    expect(mesDe('2026-11-05')).toBe('2026-11');
    expect(nombreMes('2026-11')).toBe('Noviembre de 2026');
    expect(mesEnFrase('2026-10')).toBe('octubre');
    expect(mesCorto('2026-03')).toBe('Mar');
    expect(mesCorto('2026-09')).toBe('Sept');
  });

  it('usa la fecha local', () => {
    expect(hoy(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
  });
});

describe('totalesMes', () => {
  it('cuenta solo tu parte y separa lo adelantado', () => {
    const t = totalesMes(
      [
        mov({ importe_centimos: 1500, pagado_centimos: 6000 }),
        mov({ importe_centimos: 500 }),
        mov({ tipo: 'ingreso', categoria_id: 'c3', importe_centimos: 200000 }),
        mov({ importe_centimos: 9999, fecha: '2026-10-31' }),
      ],
      '2026-11',
    );
    expect(t).toEqual({ ingresos: 200000, gastos: 2000, balance: 198000, adelantado: 4500 });
  });
});

describe('gastosMesAnterior', () => {
  const movs = [
    mov({ fecha: '2026-10-05', importe_centimos: 1000 }),
    mov({ fecha: '2026-10-13', importe_centimos: 200 }),
    mov({ fecha: '2026-10-20', importe_centimos: 3000 }),
    mov({ fecha: '2026-10-21', tipo: 'ingreso', importe_centimos: 50000 }),
    mov({ fecha: '2026-11-02', importe_centimos: 700 }),
  ];

  it('en el mes en curso compara solo hasta el mismo día', () => {
    expect(gastosMesAnterior(movs, '2026-11', '2026-11-13')).toBe(1200);
  });

  it('en un mes pasado compara el anterior entero, sin ingresos', () => {
    expect(gastosMesAnterior(movs, '2026-11', '2026-12-01')).toBe(4200);
  });

  it('un día que no existe en el mes anterior abarca ese mes entero', () => {
    const febrero = [mov({ fecha: '2026-02-28', importe_centimos: 500 })];
    expect(gastosMesAnterior(febrero, '2026-03', '2026-03-31')).toBe(500);
  });
});

describe('gastosPorCategoria', () => {
  it('ordena de mayor a menor e ignora ingresos y categorías sin gasto', () => {
    const r = gastosPorCategoria(
      [
        mov({ categoria_id: 'c1', importe_centimos: 100 }),
        mov({ categoria_id: 'c2', importe_centimos: 300 }),
        mov({ tipo: 'ingreso', categoria_id: 'c3', importe_centimos: 900 }),
      ],
      [comida, super_, nomina],
      '2026-11',
    );
    expect(r.map((x) => [x.categoria.id, x.total])).toEqual([
      ['c2', 300],
      ['c1', 100],
    ]);
  });
});

describe('reparto503020', () => {
  it('suma fijos y necesidades, separa deseos y sin clasificar, y deja el resto como ahorro', () => {
    const r = reparto503020(
      [
        mov({ tipo: 'ingreso', categoria_id: 'c3', importe_centimos: 100000 }),
        mov({ tipo_gasto: 'fijo', importe_centimos: 40000 }),
        mov({ tipo_gasto: 'necesidad', importe_centimos: 10000 }),
        mov({ tipo_gasto: 'deseo', importe_centimos: 20000 }),
        mov({ importe_centimos: 5000 }),
        mov({ tipo_gasto: 'deseo', importe_centimos: 999, fecha: '2026-10-31' }),
      ],
      '2026-11',
    );
    expect(r).toEqual({
      ingresos: 100000,
      necesidades: 50000,
      deseos: 20000,
      sinClasificar: 5000,
      ahorro: 25000,
    });
  });
});

describe('evolucion', () => {
  it('incluye meses vacíos en orden cronológico', () => {
    const r = evolucion([mov({ fecha: '2026-10-02', importe_centimos: 700 })], '2026-11', 3);
    expect(r).toEqual([
      { mes: '2026-09', ingresos: 0, gastos: 0 },
      { mes: '2026-10', ingresos: 0, gastos: 700 },
      { mes: '2026-11', ingresos: 0, gastos: 0 },
    ]);
  });
});

describe('resumenAnual', () => {
  const movs = [
    mov({ fecha: '2026-01-10', importe_centimos: 1000 }),
    mov({ fecha: '2026-03-10', importe_centimos: 5000, pagado_centimos: 9000 }),
    mov({ fecha: '2026-03-11', categoria_id: 'c2', importe_centimos: 2000 }),
    mov({ fecha: '2026-02-01', tipo: 'ingreso', categoria_id: 'c3', importe_centimos: 30000 }),
    mov({ fecha: '2025-12-31', importe_centimos: 999 }),
    mov({ fecha: '2027-01-01', importe_centimos: 999 }),
  ];

  it('suma el año, marca el mes más caro y cuenta solo tu parte', () => {
    const r = resumenAnual(movs, [comida, super_, nomina], 2026, '2026-11');
    expect(r.meses).toHaveLength(12);
    expect(r).toMatchObject({ gastos: 8000, ingresos: 30000, ahorro: 22000, mesMasCaro: '2026-03' });
    expect(r.porCategoria.map((x) => [x.categoria.id, x.total])).toEqual([
      ['c1', 6000],
      ['c2', 2000],
    ]);
  });

  it('en el año en curso la media usa los meses ya empezados', () => {
    const r = resumenAnual(movs, [comida, super_], 2026, '2026-04');
    expect(r.mesesContados).toBe(4);
    expect(r.mediaMensual).toBe(2000);
  });

  it('en un año pasado la media usa 12 meses y en uno futuro no hay media', () => {
    expect(resumenAnual(movs, [comida], 2026, '2027-05').mesesContados).toBe(12);
    expect(resumenAnual(movs, [comida], 2028, '2027-05').mediaMensual).toBe(0);
  });

  it('un año vacío no tiene mes más caro', () => {
    const r = resumenAnual([], [comida], 2026, '2026-11');
    expect(r).toMatchObject({ gastos: 0, ahorro: 0, mesMasCaro: null, porCategoria: [] });
  });
});

describe('techoEje', () => {
  it.each([
    [0, 0],
    [1, 1],
    [130000, 200000],
    [230000, 250000],
    [410000, 500000],
    [999, 1000],
  ])('%i -> %i', (valor, esperado) => {
    expect(techoEje(valor)).toBe(esperado);
  });
});

describe('ordenarCategorias', () => {
  it('deja Otros al final', () => {
    const otros: Categoria = { ...comida, id: 'x', nombre: 'Otros gastos' };
    expect(ordenarCategorias([otros, super_, comida]).map((c) => c.nombre)).toEqual([
      'Restaurantes',
      'Supermercado',
      'Otros gastos',
    ]);
  });
});

describe('fechaEnMes', () => {
  it('usa el último día si el mes es más corto', () => {
    expect(fechaEnMes('2026-02', 31)).toBe('2026-02-28');
    expect(fechaEnMes('2028-02', 31)).toBe('2028-02-29');
    expect(fechaEnMes('2026-04', 31)).toBe('2026-04-30');
    expect(fechaEnMes('2026-05', 31)).toBe('2026-05-31');
    expect(fechaEnMes('2026-11', 5)).toBe('2026-11-05');
  });
});

describe('ocurrenciasPendientes', () => {
  it('no crea nada si aún no toca', () => {
    expect(ocurrenciasPendientes('2026-11-05', 5, '2026-11-04')).toEqual({
      fechas: [],
      siguiente: '2026-11-05',
    });
  });

  it('crea la de hoy y deja la siguiente', () => {
    expect(ocurrenciasPendientes('2026-11-05', 5, '2026-11-05')).toEqual({
      fechas: ['2026-11-05'],
      siguiente: '2026-12-05',
    });
  });

  it('recupera varios meses sin abrir la app y cruza de año', () => {
    expect(ocurrenciasPendientes('2026-11-01', 1, '2027-02-10')).toEqual({
      fechas: ['2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01'],
      siguiente: '2027-03-01',
    });
  });

  it('el día 31 vuelve a 31 tras un mes corto', () => {
    expect(ocurrenciasPendientes('2027-01-31', 31, '2027-03-31').fechas).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
    ]);
  });

  it('limita las ocurrencias por pasada y continúa en la siguiente', () => {
    const r = ocurrenciasPendientes('2000-01-10', 10, '2026-11-01');
    expect(r.fechas).toHaveLength(120);
    expect(r.siguiente).toBe('2010-01-10');
  });
});

describe('generarCsv', () => {
  it('escapa separadores y neutraliza fórmulas', () => {
    const csv = generarCsv(
      [
        mov({ importe_centimos: 1500, pagado_centimos: 6000, descripcion: 'Cena; "amigos"' }),
        mov({ importe_centimos: 250, descripcion: '=SUMA(A1)', tipo_gasto: 'deseo' }),
      ],
      [comida],
    );
    expect(csv.split('\r\n')).toEqual([
      'fecha;tipo;categoria;importe;pagado;descripcion;tipo_gasto;subcategoria',
      '2026-11-05;gasto;Restaurantes;15,00;60,00;"Cena; ""amigos""";;',
      "2026-11-05;gasto;Restaurantes;2,50;;'=SUMA(A1);deseo;",
    ]);
  });
});

describe('diaAnterior', () => {
  it('cruza el cambio de mes y de año', () => {
    expect(diaAnterior('2026-11-01')).toBe('2026-10-31');
    expect(diaAnterior('2026-01-01')).toBe('2025-12-31');
    expect(diaAnterior('2024-03-01')).toBe('2024-02-29');
  });
});

describe('finVentana', () => {
  it('no se mueve mientras el mes siga dentro', () => {
    expect(finVentana('2026-11', '2026-11', 6)).toBe('2026-11');
    expect(finVentana('2026-11', '2026-06', 6)).toBe('2026-11');
  });

  it('se mueve lo justo si el mes sale por delante o por detrás', () => {
    expect(finVentana('2026-11', '2026-12', 6)).toBe('2026-12');
    expect(finVentana('2026-11', '2026-05', 6)).toBe('2026-10');
  });
});

describe('huecosRejilla', () => {
  const usos = (id: string, n: number) => Array.from({ length: n }, () => mov({ categoria_id: id }));
  const todas = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const anterior = ['a', 'b', 'c'];

  it('la primera vez elige las más usadas, en el orden de siempre', () => {
    expect(huecosRejilla([], [...usos('g', 5), ...usos('c', 3)], 'gasto', todas, 3)).toEqual(['a', 'c', 'g']);
  });

  it('conserva cada categoría en su hueco si nada se usa bastante más', () => {
    const movs = [...usos('a', 2), ...usos('b', 3), ...usos('c', 1), ...usos('g', 2)];
    expect(huecosRejilla(anterior, movs, 'gasto', todas, 3)).toEqual(anterior);
  });

  it('una nueva ocupa solo el hueco de la menos usada', () => {
    const movs = [...usos('a', 5), ...usos('b', 1), ...usos('c', 4), ...usos('g', 3)];
    expect(huecosRejilla(anterior, movs, 'gasto', todas, 3)).toEqual(['a', 'g', 'c']);
  });

  it('una categoría borrada deja su hueco a la más usada de fuera', () => {
    const movs = [...usos('a', 2), ...usos('c', 2), ...usos('f', 2)];
    expect(huecosRejilla(anterior, movs, 'gasto', ['a', 'c', 'd', 'e', 'f'], 3)).toEqual(['a', 'f', 'c']);
  });

  it('no repite categorías aunque cambien varias a la vez', () => {
    const movs = [...usos('e', 9), ...usos('f', 8), ...usos('g', 7)];
    const huecos = huecosRejilla(anterior, movs, 'gasto', todas, 3);
    expect(new Set(huecos).size).toBe(3);
    expect([...huecos].sort()).toEqual(['e', 'f', 'g']);
  });
});

describe('describirApunte', () => {
  it('usa la nota o, si no hay, la categoría', () => {
    const texto = (m: Movimiento) => describirApunte(m, [comida]).replace(/\s/g, ' ');
    expect(texto(mov({ categoria_id: 'c1', importe_centimos: 240 }))).toBe('Restaurantes, 2,40 €');
    expect(texto(mov({ descripcion: 'Cena', importe_centimos: 240 }))).toBe('Cena, 2,40 €');
  });
});

describe('importesHabituales', () => {
  const veces = (centimos: number, n: number, p: Partial<Movimiento> = {}) =>
    Array.from({ length: n }, () => mov({ importe_centimos: centimos, ...p }));

  it('ordena por repeticiones y pide al menos dos', () => {
    const movs = [...veces(240, 2), ...veces(320, 3), ...veces(999, 1)];
    expect(importesHabituales(movs, 'c1')).toEqual([320, 240]);
  });

  it('a igualdad prefiere lo más reciente y limita cuántos devuelve', () => {
    const movs = [
      ...veces(100, 2, { fecha: '2026-10-01' }),
      ...veces(200, 2, { fecha: '2026-11-01' }),
      ...veces(300, 2, { fecha: '2026-09-01' }),
    ];
    expect(importesHabituales(movs, 'c1')).toEqual([200, 100]);
  });

  it('ignora otras categorías, recurrentes y gastos con parte', () => {
    const movs = [
      ...veces(100, 3, { categoria_id: 'c2' }),
      ...veces(200, 3, { recurrente_id: 'r1' }),
      ...veces(300, 3, { pagado_centimos: 600 }),
    ];
    expect(importesHabituales(movs, 'c1')).toEqual([]);
  });
});

describe('categoriaPorImporte', () => {
  const veces = (categoria_id: string, n: number, p: Partial<Movimiento> = {}) =>
    Array.from({ length: n }, () => mov({ categoria_id, importe_centimos: 240, ...p }));

  it('elige la categoría donde más se repite el importe y pide al menos dos', () => {
    expect(categoriaPorImporte([...veces('c1', 2), ...veces('c2', 3)], 'gasto', 240)).toBe('c2');
    expect(categoriaPorImporte(veces('c1', 1), 'gasto', 240)).toBeNull();
  });

  it('a igualdad prefiere la más reciente', () => {
    const movs = [...veces('c1', 2, { fecha: '2026-10-01' }), ...veces('c2', 2, { fecha: '2026-11-01' })];
    expect(categoriaPorImporte(movs, 'gasto', 240)).toBe('c2');
  });

  it('ignora otro importe, otro tipo, recurrentes y gastos con parte', () => {
    const movs = [
      ...veces('c1', 3, { importe_centimos: 250 }),
      ...veces('c3', 3, { tipo: 'ingreso' }),
      ...veces('c1', 3, { recurrente_id: 'r1' }),
      ...veces('c1', 3, { pagado_centimos: 480 }),
    ];
    expect(categoriaPorImporte(movs, 'gasto', 240)).toBeNull();
  });
});

describe('parteEntre', () => {
  it('divide a partes iguales y redondea al céntimo', () => {
    expect(parteEntre(4800, 4)).toBe(1200);
    expect(parteEntre(1000, 3)).toBe(333);
    expect(parteEntre(1000, 6)).toBe(167);
  });
});

describe('categoriasFrecuentes', () => {
  const usos = (id: string, n: number, tipo: Movimiento['tipo'] = 'gasto') =>
    Array.from({ length: n }, () => mov({ categoria_id: id, tipo }));

  it('ordena por uso, ignora el otro tipo y pide al menos dos usos', () => {
    const movs = [...usos('c1', 3), ...usos('c2', 5), ...usos('c4', 1), ...usos('c3', 9, 'ingreso')];
    expect(categoriasFrecuentes(movs, 'gasto')).toEqual(['c2', 'c1']);
  });

  it('limita cuántas devuelve', () => {
    const movs = ['a', 'b', 'c', 'd', 'e'].flatMap((id) => usos(id, 2));
    expect(categoriasFrecuentes(movs, 'gasto', 3)).toHaveLength(3);
  });

  it('devuelve vacío si no hay historial', () => {
    expect(categoriasFrecuentes([], 'gasto')).toEqual([]);
  });
});

describe('tipoGastoAlElegir', () => {
  it('rellena el de la categoría nueva si no habías elegido nada', () => {
    expect(tipoGastoAlElegir(null, null, 'necesidad')).toBe('necesidad');
  });

  it('sigue a la categoría si el tipo era el de la anterior', () => {
    expect(tipoGastoAlElegir('fijo', 'fijo', 'deseo')).toBe('deseo');
    expect(tipoGastoAlElegir('fijo', 'fijo', null)).toBeNull();
  });

  it('respeta el que elegiste a mano', () => {
    expect(tipoGastoAlElegir('deseo', 'fijo', 'necesidad')).toBe('deseo');
  });
});

describe('tema', () => {
  it('mide el contraste como WCAG', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contraste('#ffffff', '#ffffff')).toBe(1);
  });

  it('se lee bien con cada paleta, en claro y en oscuro', () => {
    for (const p of PALETAS) {
      const { claro, oscuro } = coloresDelTema({ ...TEMA_INICIAL, paleta: p.id });
      expect(contraste(claro['--tapa'], '#f4f1e8')).toBeGreaterThanOrEqual(7);
      expect(contraste(claro['--apagado'], claro['--tapa'])).toBeGreaterThanOrEqual(4.5);
      expect(contraste(oscuro['--apagado'], oscuro['--tapa'])).toBeGreaterThanOrEqual(4.5);
      expect(contraste(oscuro['--lapiz'], oscuro['--hoja'])).toBeGreaterThanOrEqual(4.5);
      expect(contraste(oscuro['--accion'], oscuro['--hoja'])).toBeGreaterThanOrEqual(4.5);
      expect(contraste(oscuro['--sobre-accion'], oscuro['--accion'])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('sabe cuándo llega el círculo del tema a una distancia', () => {
    // A mitad de recorrido, a mitad de tiempo: la curva es simétrica.
    expect(msHastaElCirculo(214, 428)).toBeCloseTo(300, 0);
    expect(msHastaElCirculo(1000, 400)).toBeCloseTo(600, 0);
    expect(msHastaElCirculo(-100, 400)).toBeCloseTo(0, 0);
    expect(msHastaElCirculo(100, 400)).toBeLessThan(msHastaElCirculo(300, 400));
  });

  it('la pizarra de la paleta verde es la de src/estilos.css', () => {
    expect(coloresDelTema(TEMA_INICIAL).oscuro).toMatchObject({
      '--papel': '#12211b',
      '--hoja': '#1a2d26',
      '--accion': '#c8e4d9',
    });
  });
});

describe('usarUsuario', () => {
  it('separa lo guardado en el móvil por usuario y da lo antiguo al primero que entra', () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => guardado.get(k) ?? null,
      setItem: (k: string, v: string) => guardado.set(k, v),
      removeItem: (k: string) => guardado.delete(k),
    });
    const pendiente = { id: 'a1' } as Movimiento;
    guardado.set('libreta.cola', JSON.stringify([pendiente]));

    usarUsuario('ana');
    expect(leerCola()).toEqual([pendiente]);
    expect(guardado.has('libreta.cola')).toBe(false);

    usarUsuario('luis');
    expect(leerCola()).toEqual([]);
    guardarCola([{ id: 'l1' } as Movimiento]);

    // Sesión caducada y sin red: sigue el último que entró.
    usarUsuario(undefined);
    expect(leerCola()).toEqual([{ id: 'l1' }]);

    usarUsuario('ana');
    expect(leerCola()).toEqual([pendiente]);
    vi.unstubAllGlobals();
  });
});

describe('mensajeRegistro', () => {
  it('explica por qué no se pudo crear la cuenta', () => {
    expect(mensajeRegistro({ code: 'user_already_exists', message: 'User already registered' })).toMatch(
      /Ya hay una cuenta/,
    );
    // Lo que devuelve Supabase cuando el trigger `solo_invitados` rechaza el email.
    expect(
      mensajeRegistro({ code: 'unexpected_failure', message: 'Database error saving new user' }),
    ).toMatch(/no está invitado/);
    expect(mensajeRegistro({ message: 'Failed to fetch' })).toMatch(/Sin conexión/);
    expect(mensajeRegistro({ message: 'Otra cosa' })).toBe('No se pudo crear la cuenta. Otra cosa');
  });
});

describe('movimientosDeRegla', () => {
  it('copia la regla en cada fecha, subcategoría incluida', () => {
    const regla = {
      id: 'r1',
      tipo: 'gasto',
      categoria_id: 'c1',
      subcategoria_id: 's1',
      importe_centimos: 65000,
      descripcion: 'Alquiler',
      tipo_gasto: 'fijo',
      dia_del_mes: 1,
      proxima: '2026-11-01',
      activa: true,
    } as const;
    expect(movimientosDeRegla(regla, ['2026-11-01', '2026-12-01'])).toEqual([
      expect.objectContaining({ fecha: '2026-11-01', subcategoria_id: 's1', recurrente_id: 'r1' }),
      expect.objectContaining({ fecha: '2026-12-01', subcategoria_id: 's1', importe_centimos: 65000 }),
    ]);
  });
});

describe('lo guardado en el móvil', () => {
  function stubAlmacen() {
    const guardado = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => guardado.get(k) ?? null,
      setItem: (k: string, v: string) => guardado.set(k, v),
      removeItem: (k: string) => guardado.delete(k),
    });
    vi.stubGlobal('window', { dispatchEvent: vi.fn() });
    usarUsuario('prueba');
  }

  it('guarda los datos por partes y los olvida al cerrar sesión sin tocar la cola', () => {
    stubAlmacen();
    expect(leerDatos()).toEqual({ categorias: [], subcategorias: [], recientes: [] });
    guardarDatos({ categorias: [comida] });
    guardarDatos({ recientes: [mov({})] });
    expect(leerDatos()).toEqual({ categorias: [comida], subcategorias: [], recientes: [mov({})] });

    guardarCola([mov({ id: 'p1' })]);
    olvidarDatos();
    expect(leerDatos().categorias).toEqual([]);
    expect(leerCola()).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it('recuerda los huecos de la rejilla de cada tipo por separado', () => {
    stubAlmacen();
    expect(leerRejilla('gasto')).toEqual([]);
    guardarRejilla('gasto', ['c1', 'c2']);
    guardarRejilla('ingreso', ['c3']);
    expect(leerRejilla('gasto')).toEqual(['c1', 'c2']);
    expect(leerRejilla('ingreso')).toEqual(['c3']);
    vi.unstubAllGlobals();
  });

  it('lee el tema con lo que falte relleno y avisa a la app al guardarlo', () => {
    stubAlmacen();
    expect(leerTema()).toEqual(TEMA_INICIAL);
    guardarTema({ ...TEMA_INICIAL, paleta: 'cafe', modo: 'oscuro' });
    expect(leerTema()).toMatchObject({ paleta: 'cafe', modo: 'oscuro', letra: 'normal' });
    expect(leerTema()).not.toHaveProperty('aplicado');
    expect(window.dispatchEvent).toHaveBeenCalledTimes(1);

    // Un color que ya no existe vuelve a la paleta inicial.
    guardarTema({ ...TEMA_INICIAL, paleta: 'desaparecida' });
    expect(leerTema().paleta).toBe(TEMA_INICIAL.paleta);
    vi.unstubAllGlobals();
  });
});

describe('ayerSinApuntar', () => {
  const dias = (n: number, p: Partial<Movimiento> = {}) =>
    Array.from({ length: n }, (_, i) => mov({ fecha: `2026-11-${String(19 - i).padStart(2, '0')}`, ...p }));

  it('avisa si ayer está en blanco y sueles apuntar casi a diario', () => {
    expect(ayerSinApuntar(dias(10), '2026-11-21')).toBe(true);
    expect(ayerSinApuntar(dias(9), '2026-11-21')).toBe(false);
  });

  it('no avisa si ayer hay algo apuntado a mano; un recurrente no cuenta', () => {
    expect(ayerSinApuntar([...dias(14), mov({ fecha: '2026-11-20' })], '2026-11-21')).toBe(false);
    expect(
      ayerSinApuntar([...dias(14), mov({ fecha: '2026-11-20', recurrente_id: 'r1' })], '2026-11-21'),
    ).toBe(true);
    expect(ayerSinApuntar(dias(14, { recurrente_id: 'r1' }), '2026-11-21')).toBe(false);
  });
});

describe('previsionMes', () => {
  // 100 €/día en octubre y septiembre, 200 €/día en agosto: lo normal son 100 €/día.
  const historia = [
    mov({ fecha: '2026-10-03', importe_centimos: 3100 }),
    mov({ fecha: '2026-09-03', importe_centimos: 3000 }),
    mov({ fecha: '2026-08-03', importe_centimos: 6200 }),
    mov({ fecha: '2026-10-01', importe_centimos: 50000, recurrente_id: 'r1' }),
    mov({ fecha: '2026-11-05', importe_centimos: 500 }),
  ];

  it('suma lo que llevas, los recurrentes por llegar y lo normal por los días que quedan', () => {
    // 500 llevas + 50000 del alquiler que aún no ha llegado + 20 días a 100.
    expect(previsionMes(historia, '2026-11-10')).toBe(52500);
  });

  it('no cuenta dos veces un recurrente que ya ha llegado', () => {
    const conAlquiler = [
      ...historia,
      mov({ fecha: '2026-11-01', importe_centimos: 50000, recurrente_id: 'r1' }),
    ];
    expect(previsionMes(conAlquiler, '2026-11-10')).toBe(52500);
  });

  it('sin tres meses anteriores con gastos no hay previsión', () => {
    expect(previsionMes(historia.slice(1), '2026-11-10')).toBeNull();
  });
});

describe('porEncimaDeLoNormal', () => {
  const normal = ['2026-08-10', '2026-09-10', '2026-10-10'].map((fecha) =>
    mov({ fecha, importe_centimos: 10000 }),
  );
  const categorias = [comida, super_, nomina];

  it('avisa si el mes supera bastante la mediana de un mes entero', () => {
    const movs = [...normal, mov({ fecha: '2026-11-05', importe_centimos: 15000 })];
    expect(porEncimaDeLoNormal(movs, categorias, '2026-11')).toEqual([
      { categoria: comida, diferencia: 5000 },
    ]);
  });

  it('calla con poca diferencia y con categorías sin costumbre', () => {
    const movs = [
      ...normal,
      mov({ fecha: '2026-11-05', importe_centimos: 12000 }),
      mov({ fecha: '2026-08-11', categoria_id: 'c2', importe_centimos: 5000 }),
      mov({ fecha: '2026-11-06', categoria_id: 'c2', importe_centimos: 9000 }),
    ];
    expect(porEncimaDeLoNormal(movs, categorias, '2026-11')).toEqual([]);
  });

  it('sin tres meses anteriores con gastos no compara', () => {
    const movs = [...normal.slice(1), mov({ fecha: '2026-11-05', importe_centimos: 50000 })];
    expect(porEncimaDeLoNormal(movs, categorias, '2026-11')).toEqual([]);
  });
});

describe('buscar en todos los meses', () => {
  it('lo de la pantalla manda sobre lo cargado y se ordena por fecha', () => {
    const pantalla = [mov({ id: 'x', fecha: '2026-11-02', importe_centimos: 200 })];
    const todos = [
      mov({ id: 'y', fecha: '2026-10-01' }),
      mov({ id: 'x', fecha: '2026-11-02', importe_centimos: 100 }),
    ];
    expect(unirConTodos(pantalla, todos).map((m) => [m.id, m.importe_centimos])).toEqual([
      ['x', 200],
      ['y', 100],
    ]);
  });

  it('sin mes, filtrarHistorial busca en todos', () => {
    const movs = [
      mov({ fecha: '2026-11-02', descripcion: 'ITV' }),
      mov({ fecha: '2025-03-01', descripcion: 'itv' }),
    ];
    const filtros = { categoriaId: null, busqueda: 'itv', categorias: [], subcategorias: [] };
    expect(filtrarHistorial(movs, { ...filtros, mes: null })).toHaveLength(2);
    expect(filtrarHistorial(movs, { ...filtros, mes: '2026-11' })).toHaveLength(1);
  });
});

describe('diasDelMes y formatearEurosRedondo', () => {
  it('cuenta los días con bisiestos', () => {
    expect([diasDelMes('2026-02'), diasDelMes('2028-02'), diasDelMes('2026-12')]).toEqual([28, 29, 31]);
  });

  it('redondea al euro', () => {
    expect(formatearEurosRedondo(124049).replace(/\s/g, ' ')).toBe('1.240 €');
    expect(formatearEurosRedondo(124050).replace(/\s/g, ' ')).toBe('1.241 €');
  });
});

describe('topesDelMes', () => {
  it('solo las categorías con tope, de la más cerca de pasarse a la que menos', () => {
    const categorias = [{ ...comida, tope_centimos: 10000 }, { ...super_, tope_centimos: 40000 }, nomina];
    const movs = [
      mov({ importe_centimos: 12000 }),
      mov({ categoria_id: 'c2', importe_centimos: 10000 }),
      mov({ fecha: '2026-10-05', importe_centimos: 99900 }),
    ];
    expect(topesDelMes(movs, categorias, '2026-11').map((t) => [t.categoria.id, t.gastado, t.tope])).toEqual([
      ['c1', 12000, 10000],
      ['c2', 10000, 40000],
    ]);
  });
});

describe('calendarioMes', () => {
  it('empieza en lunes, ignora recurrentes y cuenta días sin gastar hasta hoy', () => {
    const movs = [
      mov({ fecha: '2026-11-02', importe_centimos: 100 }),
      mov({ fecha: '2026-11-03', importe_centimos: 10000 }),
      mov({ fecha: '2026-11-04', importe_centimos: 50000, recurrente_id: 'r1' }),
      mov({ fecha: '2026-11-04', tipo: 'ingreso', categoria_id: 'c3', importe_centimos: 900 }),
    ];
    const c = calendarioMes(movs, '2026-11', '2026-11-05');
    // El 1 de noviembre de 2026 es domingo.
    expect(c.hueco).toBe(6);
    expect(c.dias).toHaveLength(30);
    expect(c.dias.slice(0, 5).map((d) => d.nivel)).toEqual([0, 1, 4, 0, 0]);
    expect(c.dias[5].futuro).toBe(true);
    expect(c.sinGastar).toBe(3);
  });

  it('un mes pasado cuenta todos sus días', () => {
    expect(calendarioMes([], '2026-02', '2026-11-21').sinGastar).toBe(28);
  });
});

describe('cierreMes', () => {
  it('cuenta lo que pasó: totales, las tres primeras, el gasto suelto más grande y días sin gastar', () => {
    const otra: Categoria = { ...comida, id: 'c4', nombre: 'Ocio' };
    const quinta: Categoria = { ...comida, id: 'c5', nombre: 'Ropa' };
    const movs = [
      mov({ fecha: '2026-10-01', importe_centimos: 50000, recurrente_id: 'r1', categoria_id: 'c2' }),
      mov({ fecha: '2026-10-02', importe_centimos: 3000, descripcion: 'Cena' }),
      mov({ fecha: '2026-10-02', importe_centimos: 2000, categoria_id: 'c4' }),
      mov({ fecha: '2026-10-03', importe_centimos: 100, categoria_id: 'c5' }),
      mov({ fecha: '2026-10-05', tipo: 'ingreso', categoria_id: 'c3', importe_centimos: 100000 }),
    ];
    const c = cierreMes(movs, [comida, super_, nomina, otra, quinta], '2026-10');
    expect(c.totales.balance).toBe(44900);
    expect(c.primeras.map((p) => p.categoria.id)).toEqual(['c2', 'c1', 'c4']);
    expect(c.mayor?.descripcion).toBe('Cena');
    expect(c.sinGastar).toBe(29);
  });
});

describe('importeEnTexto', () => {
  it('lee importes con coma, punto, miles y símbolo delante o detrás', () => {
    expect(importeEnTexto('12,50')?.centimos).toBe(1250);
    expect(importeEnTexto('12.5 €')?.centimos).toBe(1250);
    expect(importeEnTexto('€12.50')?.centimos).toBe(1250);
    expect(importeEnTexto('1.234,56 EUR')?.centimos).toBe(123456);
    expect(importeEnTexto('nada que leer')).toBeNull();
  });

  it('prefiere el que lleva moneda: el de un justificante, no el de la fecha', () => {
    expect(importeEnTexto('Bizum del 3/11 a Pepe: 12,50 € por la cena')?.centimos).toBe(1250);
  });

  it('entiende céntimos sueltos tras "euros" o "con", pero no un número suelto', () => {
    expect(importeEnTexto('12 euros con 50')).toEqual({ centimos: 1250, trozo: '12 euros con 50' });
    expect(importeEnTexto('12 euros 5 céntimos')?.centimos).toBe(1205);
    expect(importeEnTexto('12 con 50 de cena')?.centimos).toBe(1250);
    expect(importeEnTexto('12 50')?.centimos).toBe(1200);
  });
});

describe('interpretarTexto', () => {
  const cafes: Categoria = { ...comida, id: 'c4', nombre: 'Cafés' };
  const categorias = [comida, super_, nomina, cafes];

  it('saca importe, categoría y deja el resto como nota', () => {
    expect(interpretarTexto('12,50 cena con Marta en restaurantes', categorias)).toEqual({
      centimos: 1250,
      categoriaId: 'c1',
      nota: 'Cena con Marta en restaurantes',
    });
  });

  it('encuentra la categoría en singular y sin acentos, y no repite su nombre como nota', () => {
    expect(interpretarTexto('un cafe 2,40', categorias).categoriaId).toBe('c4');
    expect(interpretarTexto('2,40 cafés', categorias).nota).toBeNull();
  });

  it('sin importe ni categoría no rellena nada', () => {
    expect(interpretarTexto('hola', categorias)).toEqual({ centimos: null, categoriaId: null, nota: 'Hola' });
  });
});

describe('precargaDeEnlace', () => {
  it('un enlace con categoría por nombre e importe', () => {
    const p = precargaDeEnlace(new URLSearchParams('categoria=supermercado&importe=3,20'), [comida, super_]);
    expect(p).toEqual({ centimos: 320, categoriaId: 'c2', nota: null });
  });

  it('de algo compartido solo usa importe y categoría', () => {
    const p = precargaDeEnlace(new URLSearchParams('text=Has pagado 45,00 € en Restaurantes'), [comida]);
    expect(p).toEqual({ centimos: 4500, categoriaId: 'c1', nota: null });
  });

  it('sin parámetros no hay precarga', () => {
    expect(precargaDeEnlace(new URLSearchParams(''), [comida])).toBeNull();
  });
});

describe('sugerirRecurrentes', () => {
  const gym = (fecha: string, p: Partial<Movimiento> = {}) =>
    mov({ fecha, categoria_id: 'c2', importe_centimos: 3500, descripcion: 'Gimnasio', ...p });
  const tresMeses = [gym('2026-08-05'), gym('2026-09-04'), gym('2026-10-06')];

  it('propone lo que se repite una vez al mes, el mismo día más o menos', () => {
    const [s] = sugerirRecurrentes(tresMeses, [], '2026-11-02');
    expect(s).toMatchObject({
      categoria_id: 'c2',
      importe_centimos: 3500,
      dia_del_mes: 6,
      proxima: '2026-11-06',
    });
  });

  it('empieza el mes que viene si este ya está apuntado o si el día ya ha pasado', () => {
    expect(sugerirRecurrentes([...tresMeses, gym('2026-11-05')], [], '2026-11-08')[0].proxima).toBe(
      '2026-12-06',
    );
    expect(sugerirRecurrentes(tresMeses, [], '2026-11-20')[0].proxima).toBe('2026-12-06');
  });

  it('no propone lo diario, lo que baila mucho de día, lo que falta un mes ni lo que ya tiene regla', () => {
    expect(sugerirRecurrentes([...tresMeses, gym('2026-09-20')], [], '2026-11-02')).toEqual([]);
    expect(
      sugerirRecurrentes([gym('2026-08-01'), gym('2026-09-15'), gym('2026-10-01')], [], '2026-11-02'),
    ).toEqual([]);
    expect(sugerirRecurrentes(tresMeses.slice(1), [], '2026-11-02')).toEqual([]);
    const regla = {
      id: 'r1',
      tipo: 'gasto' as const,
      categoria_id: 'c2',
      importe_centimos: 3500,
      descripcion: null,
      tipo_gasto: null,
      subcategoria_id: null,
      dia_del_mes: 5,
      proxima: '2026-11-05',
      activa: true,
    };
    expect(sugerirRecurrentes(tresMeses, [regla], '2026-11-02')).toEqual([]);
  });
});

describe('leerCopia', () => {
  const copia = {
    app: 'libreta',
    version: 1,
    creada: '2026-11-21',
    categorias: [{ ...comida, user_id: 'de-otra-persona' }],
    subcategorias: [],
    recurrentes: [],
    movimientos: [mov({ id: 'm1' })],
    notas: [{ mes: '2026-10', texto: 'Boda' }],
  };

  it('se queda solo con las columnas conocidas, sin user_id', () => {
    const leida = leerCopia(JSON.stringify(copia));
    expect(leida.categorias[0]).not.toHaveProperty('user_id');
    expect(leida.categorias[0]).toMatchObject({ id: 'c1', nombre: 'Restaurantes', tope_centimos: null });
    expect(leida.movimientos).toHaveLength(1);
    // Las copias anteriores a Patrimonio no traen sus tablas.
    expect(leida.operaciones).toEqual([]);
  });

  it('rechaza lo que no es una copia', () => {
    expect(() => leerCopia('no es json')).toThrow('no es una copia');
    expect(() => leerCopia(JSON.stringify({ ...copia, app: 'otra' }))).toThrow('no es una copia');
    expect(() => leerCopia(JSON.stringify({ ...copia, movimientos: [{ importe: 1 }] }))).toThrow(
      'no es una copia',
    );
  });
});

describe('casos de la revisión', () => {
  it('no lee como céntimos una fecha, una cuenta de personas ni una cantidad de cosas', () => {
    expect(importeEnTexto('Compra 12 € 21/11')?.centimos).toBe(1200);
    expect(importeEnTexto('Cena 12 con 4 amigos')?.centimos).toBe(1200);
    expect(importeEnTexto('30 euros 2 cafés')?.centimos).toBe(3000);
    expect(importeEnTexto('12 euros 50')?.centimos).toBe(1250);
  });

  it('una propuesta no empieza este mes si ya hay algo de esa categoría cerca de ese día, aunque cambie el importe', () => {
    const alquiler = (fecha: string, importe_centimos = 60000) =>
      mov({ fecha, categoria_id: 'c2', importe_centimos });
    const movs = [
      alquiler('2026-08-05'),
      alquiler('2026-09-05'),
      alquiler('2026-10-05'),
      alquiler('2026-11-01', 61000),
    ];
    expect(sugerirRecurrentes(movs, [], '2026-11-02')[0].proxima).toBe('2026-12-05');
  });
});

describe('patrimonio', () => {
  let orden = 0;
  const op = (datos: Partial<Operacion> & Pick<Operacion, 'tipo' | 'fecha'>): Operacion => ({
    id: `o${++orden}`,
    posicion_id: ['inicio', 'ajuste'].includes(datos.tipo) ? null : 'p1',
    importe_centimos: 0,
    valor_centimos: null,
    creada_en: new Date(2026, 0, 1, 0, 0, orden).toISOString(),
    ...datos,
  });
  const inicio = op({ tipo: 'inicio', fecha: '2026-10-01', importe_centimos: 1_000_000 });
  const movs = [
    mov({ id: 'antes', tipo: 'ingreso', importe_centimos: 999_999, fecha: '2026-09-30' }),
    mov({ id: 'nomina', tipo: 'ingreso', importe_centimos: 60_000, fecha: '2026-10-05' }),
    mov({
      id: 'cena',
      tipo: 'gasto',
      importe_centimos: 10_000,
      pagado_centimos: 40_000,
      fecha: '2026-10-06',
    }),
    mov({ id: 'futuro', tipo: 'gasto', importe_centimos: 5_000, fecha: '2026-12-31' }),
  ];
  const aportar = op({ tipo: 'aportar', fecha: '2026-10-10', importe_centimos: 200_000 });
  const valorar = op({ tipo: 'valor', fecha: '2026-11-10', valor_centimos: 215_000 });

  it('suma al saldo inicial solo lo posterior, hasta el día pedido y con tu parte', () => {
    expect(patrimonio([inicio], movs, '2026-11-30')?.ahorro).toBe(1_050_000);
    expect(patrimonio([inicio], movs, '2026-09-30')).toBeNull();
  });

  it('aportar no cambia el total y actualizar el valor sí', () => {
    expect(patrimonio([inicio, aportar], movs, '2026-10-31')).toMatchObject({
      ahorro: 850_000,
      invertido: 200_000,
      total: 1_050_000,
    });
    expect(patrimonio([inicio, aportar, valorar], movs, '2026-11-30')?.total).toBe(1_065_000);
  });

  it('al vender una parte, el coste se reparte y lo recibido vuelve al ahorro', () => {
    const vender = op({
      tipo: 'vender',
      fecha: '2026-11-20',
      importe_centimos: 50_000,
      valor_centimos: 250_000,
    });
    const r = patrimonio([vender, inicio, aportar], movs, '2026-11-30')!;
    expect(r.posiciones.get('p1')).toEqual({ coste: 160_000, valor: 200_000, realizado: 10_000 });
    expect(r.ahorro).toBe(900_000);
  });

  it('lo que ya se tenía no sale del ahorro, y los ajustes sí lo corrigen', () => {
    const alta = op({ tipo: 'alta', fecha: '2026-10-02', importe_centimos: 30_000, valor_centimos: 33_000 });
    const ajuste = op({ tipo: 'ajuste', fecha: '2026-10-20', importe_centimos: -1_500 });
    expect(patrimonio([inicio, alta, ajuste], [], '2026-10-31')).toMatchObject({
      ahorro: 998_500,
      invertido: 33_000,
    });
  });

  it('da el estado de una inversión en un día pasado, para vender con el valor de entonces', () => {
    expect(estadoPosicion([valorar, aportar], '2026-10-31')).toEqual({
      coste: 200_000,
      valor: 200_000,
      realizado: 0,
    });
    expect(estadoPosicion([valorar, aportar], '2026-11-30').valor).toBe(215_000);
    expect(estadoPosicion([valorar], '2026-10-31')).toEqual({ coste: 0, valor: 0, realizado: 0 });
  });

  it('la fecha del valor es la del último apunte que lo renueva, no la de aportar', () => {
    const otraMas = op({ tipo: 'aportar', fecha: '2026-11-20', importe_centimos: 10_000 });
    expect(fechaValor([otraMas, valorar, aportar])).toBe('2026-11-10');
    expect(fechaValor([otraMas, aportar])).toBe('2026-10-10');
    expect(fechaValor([])).toBeNull();
  });

  it('da un punto por mes desde el saldo inicial', () => {
    const puntos = evolucionPatrimonio([inicio, aportar, valorar], movs, '2026-11-15');
    expect(puntos.map((p) => [p.mes, p.total])).toEqual([
      ['2026-10', 1_050_000],
      ['2026-11', 1_065_000],
    ]);
  });
});
