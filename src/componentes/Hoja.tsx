import { Dialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { IconoCerrar } from './Iconos';

// Solo existe en Chromium y aún no está en los tipos del DOM de TypeScript.
declare const CloseWatcher: new () => { onclose: (() => void) | null; destroy(): void };

interface Props {
  titulo: string;
  /** "confirmacion" la centra, para preguntas cortas. Por defecto sube desde abajo en el móvil. */
  clase?: 'hoja' | 'confirmacion';
  /** Sin nada escrito que perder: también se cierra arrastrándola hacia abajo o tocando fuera. */
  ligera?: boolean;
  /** Si no se indica, está abierta mientras esté montada. Con `false` se cierra con su animación. */
  abierta?: boolean;
  /** Se llama cuando ha terminado de cerrarse, la cierre quien la cierre. */
  onCerrar: () => void;
  children: ReactNode;
}

/**
 * Ventana sobre la pantalla. Se cierra con su botón, con la tecla atrás o con Escape.
 * Arrastrar o tocar fuera solo cierra las confirmaciones y las hojas ligeras: en un formulario haría
 * perder lo escrito.
 */
export function Hoja({ titulo, clase = 'hoja', ligera = false, abierta = true, onCerrar, children }: Props) {
  // Quien la usa se entera al acabar la animación de salida: hasta entonces sigue montada.
  const [cerrada, setCerrada] = useState(false);
  const refVentana = useRef<HTMLDivElement>(null);
  // Montada ya abierta no tendría animación de entrada: se abre justo después.
  const [montada, setMontada] = useState(false);
  useEffect(() => setMontada(true), []);
  const visible = montada && abierta && !cerrada;
  const esConfirmacion = clase === 'confirmacion';

  // La tecla atrás de Android: Base UI la atiende en las hojas, pero no en los diálogos centrados.
  useEffect(() => {
    if (!esConfirmacion || !visible || !('CloseWatcher' in window)) return;
    const vigia = new CloseWatcher();
    vigia.onclose = () => setCerrada(true);
    return () => vigia.destroy();
  }, [esConfirmacion, visible]);

  const comunes = {
    open: visible,
    onOpenChangeComplete: (sigueAbierta: boolean) => {
      if (sigueAbierta) return;
      setCerrada(false);
      onCerrar();
    },
  };
  // Con el foco en la ventana y no en su primer campo, el móvil no abre el teclado sin pedirlo.
  const ventana = { ref: refVentana, initialFocus: refVentana };

  if (esConfirmacion) {
    return (
      <Dialog.Root {...comunes} onOpenChange={(sigue) => sigue || setCerrada(true)}>
        <Dialog.Portal>
          {/* Sobre una hoja abierta también oscurece: sin `forceRender` solo lo haría la de abajo. */}
          <Dialog.Backdrop forceRender className="hoja-fondo hoja-fondo-breve" />
          <Dialog.Viewport className="hoja-marco hoja-marco-centro">
            <Dialog.Popup {...ventana} className="confirmacion">
              <div className="hoja-contenido">
                <div className="hoja-cabecera">
                  <Dialog.Title>{titulo}</Dialog.Title>
                </div>
                {children}
              </div>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <Drawer.Root
      {...comunes}
      disablePointerDismissal={!ligera}
      onOpenChange={(sigue, detalles) => {
        if (sigue) return;
        // Una hoja con formulario sigue al dedo y vuelve a su sitio, en vez de cerrarse.
        if (!ligera && detalles.reason === 'swipe') return detalles.cancel();
        setCerrada(true);
      }}
    >
      <Drawer.Portal>
        <Drawer.Backdrop className="hoja-fondo" />
        <Drawer.Viewport className="hoja-marco">
          <Drawer.Popup {...ventana} className="hoja">
            {ligera && <div className="hoja-asa" aria-hidden="true" />}
            <Drawer.Content className="hoja-contenido">
              <div className="hoja-cabecera">
                <Drawer.Title>{titulo}</Drawer.Title>
                <Drawer.Close className="boton-icono" aria-label="Cerrar">
                  <IconoCerrar />
                </Drawer.Close>
              </div>
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
