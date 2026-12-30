import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const page = (f) => resolve(import.meta.dirname, f);
export default defineConfig({
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: { home: page('index.html'), box: page('mystery-box.html') } } },
});
