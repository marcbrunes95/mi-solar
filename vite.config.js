import { defineConfig } from 'vite';

// base: './' => rutas relativas, así funciona igual en Vercel, Netlify,
// GitHub Pages o abriendo el dist en cualquier sitio.
export default defineConfig({
  base: './',
  server: { open: true, port: 5173 },
  build: { outDir: 'dist' }
});
