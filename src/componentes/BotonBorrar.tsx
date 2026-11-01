import { useState } from 'react';

interface Props {
  /** Clases del botón inicial y de "Sí, borrar", para que encaje donde se use. */
  className: string;
  ariaLabel?: string;
  disabled?: boolean;
  onConfirmar: () => void;
}

/** Borrado en dos pasos dentro de la app: no depende del `confirm` del navegador, que se puede bloquear. */
export function BotonBorrar({ className, ariaLabel, disabled, onConfirmar }: Props) {
  const [seguro, setSeguro] = useState(false);

  if (!seguro) {
    return (
      <button
        type="button"
        className={className}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setSeguro(true)}
      >
        Borrar
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        autoFocus
        onClick={() => {
          setSeguro(false);
          onConfirmar();
        }}
      >
        Sí, borrar
      </button>
      <button
        type="button"
        className={className.includes('enlace') ? 'enlace' : 'boton'}
        onClick={() => setSeguro(false)}
      >
        No
      </button>
    </>
  );
}
