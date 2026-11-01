import { useState } from 'react';
import { Hoja } from './Hoja';

interface Props {
  /** Clases del botón que abre la confirmación, para que encaje donde se use. */
  className: string;
  ariaLabel?: string;
  disabled?: boolean;
  titulo: string;
  detalle?: string;
  onConfirmar: () => void;
}

/** Tarjeta de confirmación dentro de la app: no depende del `confirm` del navegador, que se puede bloquear. */
export function BotonBorrar({ className, ariaLabel, disabled, titulo, detalle, onConfirmar }: Props) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setAbierto(true)}
      >
        Borrar
      </button>
      {abierto && (
        <Hoja titulo={titulo} clase="confirmacion" onCerrar={() => setAbierto(false)}>
          {detalle && <p className="ayuda">{detalle}</p>}
          <div className="fila-botones">
            <button type="button" className="boton" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="boton boton-peligro"
              onClick={() => {
                setAbierto(false);
                onConfirmar();
              }}
            >
              Borrar
            </button>
          </div>
        </Hoja>
      )}
    </>
  );
}
