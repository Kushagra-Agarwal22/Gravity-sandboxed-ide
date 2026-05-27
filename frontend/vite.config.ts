import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  cacheDir: 'C:/tmp/devops-vite-cache',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
});
