import type { CSSProperties } from 'react';
import { flushSync } from 'react-dom';

/** Lo que el usuario o el sistema han pedido: con movimiento reducido nada espera a una animación. */
export const sinMovimiento = () => document.documentElement.dataset.movimiento === 'reducido';

let ultima: ViewTransition | null = null;

/** El nombre con el que un elemento se recoloca en una transición sin dirección. Debe ser único en la página. */
export const nombreTransicion = (nombre: string, animar = true) =>
  animar ? ({ '--vt': nombre } as CSSProperties) : undefined;

/**
 * Hace el cambio con una transición de vista. Con `adelante` o `atras` la página se desliza hacia ese lado; con
 * `abrir` la página sube desde la hoja del login; con `tema` el tema nuevo se abre en círculo; sin tipo, lo que
 * lleva `nombreTransicion` se recoloca. Sin soporte o con movimiento reducido, lo hace sin más.
 */
export function conTransicion(
  cambio: () => void,
  tipo: 'adelante' | 'atras' | 'abrir' | 'tema' | '' = '',
): void {
  if (!document.startViewTransition || sinMovimiento()) return cambio();
  const raiz = document.documentElement;
  raiz.dataset.transicion = tipo;
  if (tipo === 'adelante' || tipo === 'atras') raiz.dataset.direccion = tipo;
  else delete raiz.dataset.direccion;
  const transicion = document.startViewTransition(() => flushSync(cambio));
  ultima = transicion;
  // Si otra la ha sustituido, las marcas ya son de la nueva.
  transicion.finished.finally(() => {
    if (ultima !== transicion) return;
    delete raiz.dataset.transicion;
    delete raiz.dataset.direccion;
  });
}
