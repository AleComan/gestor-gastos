import { useEffect, useRef, useState } from 'react';
import {
  cargarCategorias,
  cargarMovimientos,
  cargarNotas,
  cargarRecurrentes,
  cargarSubcategorias,
  cargarViajes,
  restaurarCopia,
  supabase,
} from '../lib/api';
import { olvidarDatos } from '../lib/cola';
import { type Copia, leerCopia } from '../lib/copia';
import { generarCsv } from '../lib/csv';
import { fechaCorta, hoy } from '../lib/fechas';
import { conTransicion } from '../lib/transicion';
import type { Categoria, Movimiento, Subcategoria } from '../lib/tipos';
import { CambiarContrasena } from './CambiarContrasena';
import { Categorias } from './Categorias';
import { Hoja } from './Hoja';
import { IconoAnterior, IconoSiguiente } from './Iconos';
import { Aspecto, Personalizacion } from './Personalizacion';
import { Recurrentes } from './Recurrentes';
import { Viajes } from './Viajes';

interface Props {
  email: string;
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  /** Los últimos meses, para proponer recurrentes. */
  movimientos: Movimiento[];
  onCambio: () => void;
}

type Seccion = 'categorias' | 'recurrentes' | 'viajes' | 'personalizacion';

const TITULOS: Record<Seccion, string> = {
  categorias: 'Categorías',
  recurrentes: 'Recurrentes',
  viajes: 'Viajes',
  personalizacion: 'Texto y movimiento',
};

export function Ajustes({ email, categorias, subcategorias, movimientos, onCambio }: Props) {
  const [seccion, setSeccion] = useState<Seccion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [copiando, setCopiando] = useState(false);
  // La copia leída del archivo, a la espera de confirmar.
  const [restaurar, setRestaurar] = useState<Copia | null>(null);
  const [restaurada, setRestaurada] = useState<string | null>(null);
  const refArchivo = useRef<HTMLInputElement>(null);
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
      descargar(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }), `gastos-${hoy()}.csv`);
    } catch (e) {
      setError(`No se pudo exportar: ${(e as Error).message}`);
    } finally {
      setExportando(false);
    }
  }

  async function copiar() {
    setCopiando(true);
    setError(null);
    try {
      const [cats, subs, recurrentes, movs, notas, viajes] = await Promise.all([
        cargarCategorias(),
        cargarSubcategorias(),
        cargarRecurrentes(),
        cargarMovimientos(),
        cargarNotas(),
        cargarViajes(),
      ]);
      const copia: Copia = {
        app: 'libreta',
        version: 1,
        creada: hoy(),
        categorias: cats,
        subcategorias: subs,
        recurrentes,
        movimientos: movs,
        notas,
        viajes,
      };
      descargar(new Blob([JSON.stringify(copia)], { type: 'application/json' }), `libreta-${hoy()}.json`);
    } catch (e) {
      setError(`No se pudo hacer la copia: ${(e as Error).message}`);
    } finally {
      setCopiando(false);
    }
  }

  async function elegirCopia(archivo: File | undefined) {
    if (!archivo) return;
    setError(null);
    setRestaurada(null);
    try {
      setRestaurar(leerCopia(await archivo.text()));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function confirmarRestaurar() {
    if (!restaurar) return;
    setCopiando(true);
    setError(null);
    try {
      await restaurarCopia(restaurar);
      setRestaurada(`Restaurada la copia${restaurar.creada ? ` del ${fechaCorta(restaurar.creada)}` : ''}`);
      onCambio();
    } catch (e) {
      // shortcut: no es atómico; lo subido antes del fallo se queda. Pasar a una función de Postgres si llega a molestar.
      setError(
        `No se pudo restaurar entera: ${(e as Error).message} Lo que se subió antes del fallo se queda; puedes repetirla.`,
      );
    } finally {
      setCopiando(false);
      setRestaurar(null);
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
        ) : seccion === 'viajes' ? (
          <Viajes categorias={categorias} />
        ) : seccion === 'recurrentes' ? (
          <Recurrentes
            categorias={categorias}
            subcategorias={subcategorias}
            movimientos={movimientos}
            onCambio={onCambio}
          />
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
              <button className="ajuste" onClick={() => abrir('viajes')}>
                <span className="ajuste-texto">
                  Viajes
                  <small>Cuánto has gastado en cada uno</small>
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
            <li>
              <button className="ajuste" disabled={copiando} onClick={copiar}>
                <span className="ajuste-texto">
                  Copia de seguridad
                  <small>Todo en un archivo, para guardarlo aparte</small>
                </span>
              </button>
            </li>
            <li>
              <button className="ajuste" disabled={copiando} onClick={() => refArchivo.current?.click()}>
                <span className="ajuste-texto">
                  {copiando && restaurar ? 'Restaurando…' : 'Restaurar una copia'}
                  <small>{restaurada ?? 'Sube un archivo de copia de seguridad'}</small>
                </span>
              </button>
              <input
                ref={refArchivo}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  elegirCopia(e.target.files?.[0]);
                  // Así se puede volver a elegir el mismo archivo.
                  e.target.value = '';
                }}
              />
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
      <Hoja
        titulo={`¿Restaurar la copia${restaurar?.creada ? ` del ${fechaCorta(restaurar.creada)}` : ''}?`}
        clase="confirmacion"
        abierta={restaurar !== null && !copiando}
        onCerrar={() => copiando || setRestaurar(null)}
      >
        {restaurar && (
          <p className="ayuda">
            Trae{' '}
            {[
              cuantos(restaurar.movimientos.length, 'movimiento'),
              cuantos(restaurar.categorias.length, 'categoría'),
              cuantos(restaurar.recurrentes.length, 'recurrente'),
              cuantos(restaurar.notas.length, 'nota'),
            ].join(', ')}{' '}
            y {cuantos(restaurar.viajes.length, 'viaje')}. Todo lo que está en la copia vuelve a quedar como
            estaba entonces, aunque después lo cambiaras o lo borraras. Lo que no está en la copia se queda
            como está.
          </p>
        )}
        <div className="fila-botones">
          <button type="button" className="boton" onClick={() => setRestaurar(null)}>
            Cancelar
          </button>
          <button type="button" className="boton boton-principal" onClick={confirmarRestaurar}>
            Restaurar
          </button>
        </div>
      </Hoja>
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

function descargar(contenido: Blob, nombre: string) {
  const url = URL.createObjectURL(contenido);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  // Safari empieza la descarga más tarde: si se revoca enseguida, falla.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** "1 nota", "3 notas". */
function cuantos(n: number, palabra: string): string {
  return `${n} ${palabra}${n === 1 ? '' : 's'}`;
}
