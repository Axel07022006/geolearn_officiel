import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // Les appels /api/... sont redirigés vers le serveur Node.js
    proxy: { '/api': 'http://localhost:3001' },
  },
});
