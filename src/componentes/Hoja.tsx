import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { IconoCerrar } from './Iconos';

interface Props {
  titulo: string;
  /** "confirmacion" la centra, para preguntas cortas. Por defecto sube desde abajo en el móvil. */
  clase?: string;
  onCerrar: () => void;
  children: ReactNode;
}

/**
 * Ventana sobre la pantalla. Se cierra con su botón, con la tecla atrás o con Escape.
 * Tocar fuera solo cierra las confirmaciones: en un formulario haría perder lo escrito.
 */
export function Hoja({ titulo, clase = 'hoja', onCerrar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const esConfirmacion = clase === 'confirmacion';

  useLayoutEffect(() => {
    const dialogo = ref.current!;
    dialogo.showModal();
    // Con el foco en la ventana y no en su primer campo, el móvil no abre el teclado sin pedirlo.
    dialogo.focus();
    // Cerrarla antes de desmontarla devuelve el foco al botón que la abrió.
    return () => dialogo.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={clase}
      aria-label={titulo}
      tabIndex={-1}
      // React monta dos veces en desarrollo: se ignora el aviso de un cierre si ya está abierta otra vez.
      onClose={(e) => {
        if (!e.currentTarget.open) onCerrar();
      }}
      // El contenido va en un div, así que un clic sobre el propio dialog es un clic en el fondo.
      onClick={(e) => {
        if (esConfirmacion && e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="hoja-contenido">
        <div className="hoja-cabecera">
          <h2>{titulo}</h2>
          {!esConfirmacion && (
            <button type="button" className="boton-icono" aria-label="Cerrar" onClick={onCerrar}>
              <IconoCerrar />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
