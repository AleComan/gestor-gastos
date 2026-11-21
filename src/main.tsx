import '@fontsource-variable/recursive/casl.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './estilos.css';
import { registrarError } from './lib/api';
import { guardarTema, leerTema } from './lib/tema';

// Recalcula lo guardado por si esta versión cambia algún color.
guardarTema(leerTema());

// Los fallos que nadie ve se guardan para leerlos en el panel de Supabase.
window.addEventListener('error', (e) => registrarError(e.message, (e.error as Error | undefined)?.stack));
window.addEventListener('unhandledrejection', (e) => {
  const motivo = e.reason as Error | undefined;
  registrarError(motivo?.message ?? String(e.reason), motivo?.stack);
});

// Sin esto, Android puede borrar lo guardado si falta espacio, también lo que aún no se ha subido.
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
