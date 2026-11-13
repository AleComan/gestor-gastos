import type { CSSProperties } from 'react';
import { flushSync } from 'react-dom';

/** Lo que el usuario o el sistema han pedido: con movimiento reducido nada espera a una animación. */
export const sinMovimiento = () => document.documentElement.dataset.movimiento === 'reducido';

let activa: ViewTransition | null = null;
let ultima: ViewTransition | null = null;
let saltada = false;

/** Empieza una transición de vista y la apunta, para que un toque mientras dura no se pierda. */
export function iniciarTransicion(actualizar: () => void): ViewTransition {
  const transicion = document.startViewTransition(actualizar);
  activa = transicion;
  transicion.finished.finally(() => {
    if (activa === transicion) activa = null;
  });
  return transicion;
}

// Mientras dura una transición el navegador manda los toques a la raíz y se perderían, también las cifras
// tecleadas justo después de apuntar. Al tocar, la animación se acaba al momento y el toque llega a lo de debajo.
document.addEventListener(
  'pointerdown',
  (e) => {
    saltada = Boolean(activa) && e.target === document.documentElement;
    if (saltada) activa!.skipTransition();
  },
  true,
);
document.addEventListener(
  'click',
  (e) => {
    if (!saltada || e.target !== document.documentElement) return;
    saltada = false;
    const debajo = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>('button, a, label, summary, input, select, textarea');
    if (debajo?.matches('input, select, textarea')) debajo.focus();
    else debajo?.click();
  },
  true,
);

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
): ViewTransition | undefined {
  if (!document.startViewTransition || sinMovimiento()) return void cambio();
  const raiz = document.documentElement;
  raiz.dataset.transicion = tipo;
  if (tipo === 'adelante' || tipo === 'atras') raiz.dataset.direccion = tipo;
  else delete raiz.dataset.direccion;
  const transicion = iniciarTransicion(() => flushSync(cambio));
  ultima = transicion;
  // Si otra la ha sustituido, las marcas ya son de la nueva.
  transicion.finished.finally(() => {
    if (ultima !== transicion) return;
    delete raiz.dataset.transicion;
    delete raiz.dataset.direccion;
  });
  return transicion;
}
