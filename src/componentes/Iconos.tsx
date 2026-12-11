import type { ReactNode } from 'react';
import { claveIcono, ICONOS } from '../lib/iconos';

export function IconoCategoria({ valor }: { valor: string }) {
  return (
    <Icono>
      <path d={ICONOS[claveIcono(valor)].trazo} />
    </Icono>
  );
}

export function IconoMas() {
  return (
    <Icono>
      <path d="M12 5v14M5 12h14" />
    </Icono>
  );
}

export function IconoMicro() {
  return (
    <Icono>
      <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" />
    </Icono>
  );
}

export function IconoBuscar() {
  return (
    <Icono>
      <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.5-4.5" />
    </Icono>
  );
}

export function IconoFiltro() {
  return (
    <Icono>
      <path d="M4 5h16l-6 7v6l-4 2v-8z" />
    </Icono>
  );
}

export function IconoCalendario() {
  return (
    <Icono>
      <path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4" />
    </Icono>
  );
}

export function IconoTodas() {
  return (
    <Icono>
      <path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z" />
    </Icono>
  );
}

export function IconoBorrarTecla() {
  return (
    <Icono>
      <path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5" />
    </Icono>
  );
}

export function IconoCerrar() {
  return (
    <Icono>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icono>
  );
}

export function IconoPapelera() {
  return (
    <Icono>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
    </Icono>
  );
}

function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      className="icono"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconoApuntar() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </Icono>
  );
}

export function IconoHistorial() {
  return (
    <Icono>
      <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
    </Icono>
  );
}

export function IconoResumen() {
  return (
    <Icono>
      <path d="M12 3a9 9 0 1 0 9 9h-9z" />
      <path d="M16 3.9A9 9 0 0 1 20.1 8H16z" />
    </Icono>
  );
}

export function IconoPatrimonio() {
  return (
    <Icono>
      <path d="m4 17 5-5 4 3 7-8M15 7h5v5" />
    </Icono>
  );
}

export function IconoAjustes() {
  return (
    <Icono>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </Icono>
  );
}

export function IconoAnterior() {
  return (
    <Icono>
      <path d="m15 6-6 6 6 6" />
    </Icono>
  );
}

export function IconoSiguiente() {
  return (
    <Icono>
      <path d="m9 6 6 6-6 6" />
    </Icono>
  );
}
