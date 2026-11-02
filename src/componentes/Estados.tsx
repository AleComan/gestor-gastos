import type { ReactNode } from 'react';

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
