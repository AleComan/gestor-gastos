import '@fontsource-variable/recursive/casl.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './estilos.css';
import { guardarTema, leerTema } from './lib/tema';

// Recalcula lo guardado por si esta versión cambia algún color.
guardarTema(leerTema());

// Sin esto, Android puede borrar lo guardado si falta espacio, también lo que aún no se ha subido.
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
