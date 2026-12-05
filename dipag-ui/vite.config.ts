import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // La app llama a /api y Vite lo reenvía al back-end: no hace falta CORS
    proxy: {
      '/api': { target: 'http://127.0.0.1:3000', xfwd: true, rewrite: (p) => p.replace(/^\/api/, '') },
    },
  },
});
