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

/**
 * Los meses por los que se pasa página para ir de `desde` a `hasta`, sin `desde` y acabando en `hasta`. Con más de
 * `maximo` meses de distancia se saltan algunos, repartidos: hojear un año entero sería demasiado largo.
 */
export function paginasEntre(desde: string, hasta: string, maximo = 6): string[] {
  const [a1, m1] = desde.split('-').map(Number);
  const [a2, m2] = hasta.split('-').map(Number);
  const distancia = a2 * 12 + m2 - (a1 * 12 + m1);
  const paginas = Math.min(Math.abs(distancia), maximo);
  return Array.from({ length: paginas }, (_, i) =>
    sumarMeses(desde, Math.round((distancia * (i + 1)) / paginas)),
  );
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

/** Cuántos días tiene un mes como "2026-02". */
export function diasDelMes(mes: string): number {
  return new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
}
