import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// El commit publicado: Ajustes lo enseña para saber qué versión tiene cada uno.
function version(): string {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'desconocida';
  }
}

export default defineConfig({
  define: { 'import.meta.env.VITE_VERSION': JSON.stringify(version()) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
      manifest: {
        name: 'Libreta',
        short_name: 'Libreta',
        description: 'Apunta y visualiza tus gastos e ingresos',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        background_color: '#1f4a3c',
        theme_color: '#1f4a3c',
        // Compartir un texto con la Libreta (un justificante de Bizum, por ejemplo) abre Apuntar con su importe.
        share_target: { action: '/', method: 'GET', params: { title: 'title', text: 'text' } },
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
