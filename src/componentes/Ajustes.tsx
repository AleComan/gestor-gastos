import { useState } from 'react';
import { cargarMovimientos, supabase } from '../lib/api';
import { generarCsv } from '../lib/csv';
import { hoy } from '../lib/fechas';
import type { Categoria, Subcategoria } from '../lib/tipos';
import { Categorias } from './Categorias';
import { Recurrentes } from './Recurrentes';

interface Props {
  email: string;
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  onCambio: () => void;
}

export function Ajustes({ email, categorias, subcategorias, onCambio }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);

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

  return (
    <div className="resumen">
      <h1>Ajustes</h1>

      <Categorias categorias={categorias} subcategorias={subcategorias} onCambio={onCambio} />

      <Recurrentes categorias={categorias} onCambio={onCambio} />

      <section className="tarjeta">
        <h2>Tus datos</h2>
        <p className="ayuda">Descarga una copia de todos tus movimientos para abrirla en Excel.</p>
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        <button className="boton" disabled={exportando} onClick={exportar}>
          {exportando ? 'Exportando…' : 'Exportar a CSV'}
        </button>
      </section>

      <section className="tarjeta">
        <h2>Cuenta</h2>
        <p className="ayuda">{email}</p>
        <button className="boton" onClick={() => supabase.auth.signOut()}>
          Cerrar sesión
        </button>
      </section>
    </div>
  );
}
