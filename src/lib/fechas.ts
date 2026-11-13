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

/** "octubre", para usarlo dentro de una frase. */
export function mesEnFrase(mes: string): string {
  return aDate(mes).toLocaleDateString('es-ES', { month: 'long' });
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

/** Día de una lista: "Hoy", "Ayer" o "Mié 28". El mes ya lo dice el título de la pantalla. */
export function diaCorto(fecha: string, referencia = hoy()): string {
  if (fecha === referencia) return 'Hoy';
  if (fecha === diaAnterior(referencia)) return 'Ayer';
  const dia = diaADate(fecha);
  const semana = dia.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
  return `${capitalizar(semana)} ${dia.getDate()}`;
}

/** Fecha como "1 dic". */
export function fechaCorta(fecha: string): string {
  return diaADate(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
}
