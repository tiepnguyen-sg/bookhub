import { defineConfig } from 'vite';

export default defineConfig({
  server: { proxy: { '/api': 'http://localhost:8787' } },
  preview: { host: '0.0.0.0' }
});
