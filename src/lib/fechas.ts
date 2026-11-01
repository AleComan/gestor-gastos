function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

/** Hoy en hora local, como "2026-11-01". */
export function hoy(ahora = new Date()): string {
  return `${ahora.getFullYear()}-${dosCifras(ahora.getMonth() + 1)}-${dosCifras(ahora.getDate())}`;
}

/** Mes como "2026-11". */
export function mesDe(fecha: string): string {
  return fecha.slice(0, 7);
}

export function sumarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${dosCifras((total % 12) + 1)}`;
}

function aDate(mes: string): Date {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m - 1, 1);
}

function capitalizar(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function nombreMes(mes: string): string {
  return capitalizar(aDate(mes).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));
}

export function mesCorto(mes: string): string {
  return capitalizar(aDate(mes).toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''));
}

function diaADate(fecha: string): Date {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d);
}

/** El día anterior, como "2026-10-31". */
export function diaAnterior(fecha: string): string {
  const dia = diaADate(fecha);
  dia.setDate(dia.getDate() - 1);
  return hoy(dia);
}

/** "Hoy, 1 de noviembre", "Ayer, 31 de octubre" o "Viernes, 30 de octubre". */
export function nombreDia(fecha: string, referencia = hoy()): string {
  const dia = diaADate(fecha);
  const ayer = diaADate(referencia);
  ayer.setDate(ayer.getDate() - 1);
  if (fecha === referencia || fecha === hoy(ayer)) {
    const relativo = fecha === referencia ? 'Hoy' : 'Ayer';
    return `${relativo}, ${dia.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`;
  }
  return capitalizar(dia.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
}

/** Fecha como "1 dic". */
export function fechaCorta(fecha: string): string {
  return diaADate(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
}
