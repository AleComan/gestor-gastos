import { type FormEvent, useState } from 'react';
import { borrarCategoria, cargarMovimientos, crearCategoria, supabase } from '../lib/api';
import { generarCsv } from '../lib/csv';
import { hoy } from '../lib/fechas';
import type { Categoria, Tipo } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { Recurrentes } from './Recurrentes';

interface Props {
  email: string;
  categorias: Categoria[];
  onCambio: () => void;
}

export function Ajustes({ email, categorias, onCambio }: Props) {
  const [nombre, setNombre] = useState('');
  const [icono, setIcono] = useState('');
  const [tipo, setTipo] = useState<Tipo>('gasto');
  const [error, setError] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);

  async function exportar() {
    setExportando(true);
    setError(null);
    try {
      const csv = generarCsv(await cargarMovimientos(), categorias);
      // El BOM hace que Excel lea bien los acentos.
      const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `gastos-${hoy()}.csv`;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(`No se pudo exportar: ${(e as Error).message}`);
    } finally {
      setExportando(false);
    }
  }

  async function anadir(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await crearCategoria(nombre.trim(), tipo, icono.trim() || '🏷️');
      setNombre('');
      setIcono('');
      onCambio();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function quitar(c: Categoria) {
    setError(null);
    try {
      await borrarCategoria(c.id);
      onCambio();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="resumen">
      <h1>Ajustes</h1>
      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}

      <section className="tarjeta">
        <h2>Categorías</h2>
        {(['gasto', 'ingreso'] as const).map((t) => (
          <div key={t}>
            <h3>{t === 'gasto' ? 'Gastos' : 'Ingresos'}</h3>
            <ul className="lista">
              {categorias
                .filter((c) => c.tipo === t)
                .map((c) => (
                  <li key={c.id} className="fila-categoria">
                    <span>
                      <span aria-hidden="true">{c.icono}</span> {c.nombre}
                    </span>
                    <span>
                      <BotonBorrar
                        className="enlace"
                        ariaLabel={`Borrar ${c.nombre}`}
                        titulo={`¿Borrar la categoría "${c.nombre}"?`}
                        onConfirmar={() => quitar(c)}
                      />
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ))}

        <form className="formulario" onSubmit={anadir}>
          <h3>Nueva categoría</h3>
          <div className="fila-campos">
            <label className="campo campo-icono">
              Emoji
              <input
                value={icono}
                maxLength={8}
                placeholder="🏷️"
                onChange={(e) => setIcono(e.target.value)}
              />
            </label>
            <label className="campo">
              Nombre
              <input required maxLength={40} value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </label>
          </div>
          <label className="campo">
            Tipo
            <select value={tipo} onChange={(e) => setTipo(e.target.value as Tipo)}>
              <option value="gasto">Gasto</option>
              <option value="ingreso">Ingreso</option>
            </select>
          </label>
          <button className="boton">Añadir categoría</button>
        </form>
      </section>

      <Recurrentes categorias={categorias} onCambio={onCambio} />

      <section className="tarjeta">
        <h2>Tus datos</h2>
        <p className="ayuda">Descarga una copia de todos tus movimientos para abrirla en Excel.</p>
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
