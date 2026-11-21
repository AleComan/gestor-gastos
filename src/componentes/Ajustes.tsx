import { useEffect, useState } from 'react';
import { cargarMovimientos, supabase } from '../lib/api';
import { olvidarDatos } from '../lib/cola';
import { generarCsv } from '../lib/csv';
import { hoy } from '../lib/fechas';
import { conTransicion } from '../lib/transicion';
import type { Categoria, Subcategoria } from '../lib/tipos';
import { CambiarContrasena } from './CambiarContrasena';
import { Categorias } from './Categorias';
import { IconoAnterior, IconoSiguiente } from './Iconos';
import { Aspecto, Personalizacion } from './Personalizacion';
import { Recurrentes } from './Recurrentes';

interface Props {
  email: string;
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  onCambio: () => void;
}

type Seccion = 'categorias' | 'recurrentes' | 'personalizacion';

const TITULOS: Record<Seccion, string> = {
  categorias: 'Categorías',
  recurrentes: 'Recurrentes',
  personalizacion: 'Texto y movimiento',
};

export function Ajustes({ email, categorias, subcategorias, onCambio }: Props) {
  const [seccion, setSeccion] = useState<Seccion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [cambiando, setCambiando] = useState(false);
  const [cambiada, setCambiada] = useState(false);
  // La tecla atrás del móvil vuelve al menú en vez de salir de la app.
  useEffect(() => {
    if (!seccion) return;
    const alRetroceder = (e: PopStateEvent) => {
      // El gesto atrás de iOS ya anima la vuelta: otra animación encima se vería doble.
      if (e.hasUAVisualTransition) setSeccion(null);
      else conTransicion(() => setSeccion(null), 'atras');
    };
    window.addEventListener('popstate', alRetroceder);
    return () => window.removeEventListener('popstate', alRetroceder);
  }, [seccion]);

  function abrir(nueva: Seccion) {
    window.history.pushState({ seccion: nueva }, '');
    conTransicion(() => {
      window.scrollTo(0, 0);
      setSeccion(nueva);
    }, 'adelante');
  }

  async function exportar() {
    setExportando(true);
    setError(null);
    try {
      const csv = generarCsv(await cargarMovimientos(), categorias, subcategorias);
      // El BOM hace que Excel lea bien los acentos.
      const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `gastos-${hoy()}.csv`;
      enlace.click();
      // Safari empieza la descarga más tarde: si se revoca enseguida, falla.
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      setError(`No se pudo exportar: ${(e as Error).message}`);
    } finally {
      setExportando(false);
    }
  }

  if (seccion) {
    return (
      <div className="ajustes">
        <div className="ajustes-titulo">
          <button className="boton-icono" aria-label="Volver a Ajustes" onClick={() => window.history.back()}>
            <IconoAnterior />
          </button>
          <h1>{TITULOS[seccion]}</h1>
        </div>
        {seccion === 'categorias' ? (
          <Categorias categorias={categorias} subcategorias={subcategorias} onCambio={onCambio} />
        ) : seccion === 'recurrentes' ? (
          <Recurrentes categorias={categorias} subcategorias={subcategorias} onCambio={onCambio} />
        ) : (
          <Personalizacion />
        )}
      </div>
    );
  }

  const gastos = categorias.filter((c) => c.tipo === 'gasto').length;
  return (
    <div className="ajustes">
      <div className="ajustes-titulo ajustes-titulo-menu">
        <h1>Ajustes</h1>
      </div>
      <div className="ajustes-menu">
        <Aspecto />

        <section className="tarjeta">
          <h2>Tu libreta</h2>
          <ul className="lista lista-filas">
            <li>
              <button className="ajuste" onClick={() => abrir('categorias')}>
                <span className="ajuste-texto">
                  Categorías
                  <small>
                    {gastos} de gastos, {categorias.length - gastos} de ingresos
                  </small>
                </span>
                <IconoSiguiente />
              </button>
            </li>
            <li>
              <button className="ajuste" onClick={() => abrir('recurrentes')}>
                <span className="ajuste-texto">
                  Recurrentes
                  <small>Lo que se apunta solo cada mes</small>
                </span>
                <IconoSiguiente />
              </button>
            </li>
            <li>
              <button className="ajuste" onClick={() => abrir('personalizacion')}>
                <span className="ajuste-texto">
                  Texto y movimiento
                  <small>Tamaño de letra, esquinas y animaciones</small>
                </span>
                <IconoSiguiente />
              </button>
            </li>
            <li>
              <button className="ajuste" disabled={exportando} onClick={exportar}>
                <span className="ajuste-texto">
                  {exportando ? 'Exportando…' : 'Exportar a CSV'}
                  <small>Todos tus movimientos, para abrirlos en Excel</small>
                </span>
              </button>
            </li>
          </ul>
        </section>

        <section className="tarjeta">
          <h2>Cuenta</h2>
          <ul className="lista lista-filas">
            <li>
              <button className="ajuste" onClick={() => setCambiando(true)}>
                <span className="ajuste-texto">
                  Cambiar contraseña
                  <small>{cambiada ? 'Cambiada' : 'La que usas para entrar'}</small>
                </span>
              </button>
            </li>
            <li>
              <button
                className="ajuste"
                onClick={() => {
                  olvidarDatos();
                  supabase.auth.signOut();
                }}
              >
                <span className="ajuste-texto">
                  Cerrar sesión
                  <small>{email}</small>
                </span>
              </button>
            </li>
          </ul>
          <p className="ayuda">Versión {import.meta.env.VITE_VERSION}</p>
        </section>
      </div>
      {error && (
        <p className="aviso aviso-error aviso-arriba" role="alert">
          {error}
        </p>
      )}
      {cambiando && (
        <CambiarContrasena
          email={email}
          onCerrar={() => setCambiando(false)}
          onCambiada={() => setCambiada(true)}
        />
      )}
    </div>
  );
}
