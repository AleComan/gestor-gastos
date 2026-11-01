import { useEffect, useRef, useState } from 'react';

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
  const refTarjeta = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (abierto) refTarjeta.current?.showModal();
  }, [abierto]);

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
        <dialog ref={refTarjeta} className="confirmacion" onClose={() => setAbierto(false)}>
          <h2>{titulo}</h2>
          {detalle && <p className="ayuda">{detalle}</p>}
          <div className="fila-botones">
            <button type="button" className="boton" autoFocus onClick={() => refTarjeta.current?.close()}>
              Cancelar
            </button>
            <button
              type="button"
              className="boton boton-peligro"
              onClick={() => {
                refTarjeta.current?.close();
                onConfirmar();
              }}
            >
              Borrar
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
