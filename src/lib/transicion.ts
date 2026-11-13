import { flushSync } from 'react-dom';

/** Lo que el usuario o el sistema han pedido: con movimiento reducido nada espera a una animación. */
export const sinMovimiento = () => document.documentElement.dataset.movimiento === 'reducido';

let ultima: ViewTransition | null = null;

/** Hace el cambio deslizando la página hacia `direccion`; sin soporte o con movimiento reducido, lo hace sin más. */
export function conTransicion(cambio: () => void, direccion: 'adelante' | 'atras'): void {
  if (!document.startViewTransition || sinMovimiento()) return cambio();
  const raiz = document.documentElement;
  raiz.dataset.direccion = direccion;
  const transicion = document.startViewTransition(() => flushSync(cambio));
  ultima = transicion;
  // Si otra la ha sustituido, la dirección ya es de la nueva.
  transicion.finished.finally(() => {
    if (ultima === transicion) delete raiz.dataset.direccion;
  });
}
