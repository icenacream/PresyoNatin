import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  // Keep HTML, public assets, environment files, and build output inside client/.
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  server: { watch: { ignored: ['**/.qa/**', '**/.local-tools/**', '**/*-debug.log'] } },
});
