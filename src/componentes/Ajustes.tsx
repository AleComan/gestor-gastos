import { useEffect, useState } from 'react';
import { cargarMovimientos, supabase } from '../lib/api';
import { guardarTema, leerTema, olvidarDatos, type Tema } from '../lib/cola';
import { generarCsv } from '../lib/csv';
import { hoy } from '../lib/fechas';
import type { Categoria, Subcategoria } from '../lib/tipos';
import { Categorias } from './Categorias';
import { IconoAnterior, IconoSiguiente } from './Iconos';
import { Recurrentes } from './Recurrentes';

interface Props {
  email: string;
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  onCambio: () => void;
}

type Seccion = 'categorias' | 'recurrentes';

const TITULOS: Record<Seccion, string> = { categorias: 'Categorías', recurrentes: 'Recurrentes' };

const MODOS: { valor: Tema['modo']; etiqueta: string }[] = [
  { valor: 'sistema', etiqueta: 'Sistema' },
  { valor: 'claro', etiqueta: 'Claro' },
  { valor: 'oscuro', etiqueta: 'Oscuro' },
];

const PALETAS: { valor: Tema['paleta']; etiqueta: string }[] = [
  { valor: 'verde', etiqueta: 'Verde' },
  { valor: 'ciruela', etiqueta: 'Ciruela' },
  { valor: 'grafito', etiqueta: 'Grafito' },
  { valor: 'cafe', etiqueta: 'Café' },
];

export function Ajustes({ email, categorias, subcategorias, onCambio }: Props) {
  const [seccion, setSeccion] = useState<Seccion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [tema, setTema] = useState(leerTema);

  function cambiarTema(cambio: Partial<Tema>) {
    const nuevo = { ...tema, ...cambio };
    guardarTema(nuevo);
    setTema(nuevo);
  }

  // La tecla atrás del móvil vuelve al menú en vez de salir de la app.
  useEffect(() => {
    const alRetroceder = () => setSeccion(null);
    window.addEventListener('popstate', alRetroceder);
    return () => window.removeEventListener('popstate', alRetroceder);
  }, []);

  function abrir(nueva: Seccion) {
    window.history.pushState({ seccion: nueva }, '');
    window.scrollTo(0, 0);
    setSeccion(nueva);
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
        ) : (
          <Recurrentes categorias={categorias} onCambio={onCambio} />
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
        <li className="ajuste-tema">
          <div className="campo">
            Tema
            <div className="segmentado segmentado-3" role="group" aria-label="Tema">
              {MODOS.map((m) => (
                <button
                  key={m.valor}
                  type="button"
                  aria-pressed={tema.modo === m.valor}
                  onClick={() => cambiarTema({ modo: m.valor })}
                >
                  {m.etiqueta}
                </button>
              ))}
            </div>
          </div>
          <div className="campo">
            Color de la tapa
            <div className="segmentado segmentado-4" role="group" aria-label="Color de la tapa">
              {PALETAS.map((p) => (
                <button
                  key={p.valor}
                  type="button"
                  aria-pressed={tema.paleta === p.valor}
                  onClick={() => cambiarTema({ paleta: p.valor })}
                >
                  {p.etiqueta}
                </button>
              ))}
            </div>
          </div>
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
      {error && (
        <p className="aviso aviso-error aviso-arriba" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
