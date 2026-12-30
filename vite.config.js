import { defineConfig } from 'vite';

// Por ahora se publica solo index.html. La Mystery Box (mystery-box.html) queda en el repo, sin publicar.
export default defineConfig({ build: { target: 'es2022' } });
