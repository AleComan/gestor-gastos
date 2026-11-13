import '@fontsource-variable/recursive/casl.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './estilos.css';
import { guardarTema, leerTema } from './lib/tema';

// Recalcula lo guardado por si esta versión cambia algún color.
guardarTema(leerTema());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
