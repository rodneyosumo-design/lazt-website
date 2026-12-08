import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// laztstudios.com is a custom domain (public/CNAME), so the site is served from "/".
export default defineConfig({
  base: '/',
  plugins: [react()],
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
});
