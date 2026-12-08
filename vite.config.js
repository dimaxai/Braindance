import { defineConfig } from 'vite';
export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'studio.html', 'groove.html', 'aperture.html'] } },
});
