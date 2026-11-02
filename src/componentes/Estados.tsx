import type { ReactNode } from 'react';
import { IconoCerrar } from './Iconos';

/** Va en el flujo de la página para no tapar controles. */
export function AvisoError({
  children,
  onReintentar,
  onCorregir,
  onCerrar,
}: {
  children: ReactNode;
  onReintentar?: () => void;
  onCorregir?: () => void;
  onCerrar?: () => void;
}) {
  return (
    <div className="aviso aviso-error aviso-acciones" role="alert">
      <p>{children}</p>
      {onReintentar && (
        <button type="button" className="enlace" onClick={onReintentar}>
          Reintentar
        </button>
      )}
      {onCorregir && (
        <button type="button" className="enlace" onClick={onCorregir}>
          Corregir
        </button>
      )}
      {onCerrar && (
        <button type="button" className="boton-icono" aria-label="Cerrar aviso" onClick={onCerrar}>
          <IconoCerrar />
        </button>
      )}
    </div>
  );
}

/** Página sin datos: dice qué pasa y, si hay algo que hacer, lo ofrece. */
export function Vacio({
  children,
  accion,
  onAccion,
}: {
  children: ReactNode;
  accion?: string;
  onAccion?: () => void;
}) {
  return (
    <div className="vacio">
      <p>{children}</p>
      {accion && (
        <button className="boton" onClick={onAccion}>
          {accion}
        </button>
      )}
    </div>
  );
}

/** Renglones en blanco mientras llegan los datos, para que la página no salte al cargar. */
export function Esqueleto({ filas = 5 }: { filas?: number }) {
  return (
    <div className="esqueleto" role="status">
      <span className="oculto">Cargando…</span>
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="esqueleto-fila" aria-hidden="true">
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}
