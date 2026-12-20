import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// În timpul dezvoltării, Vite trimite mai departe cererile /api către serverul Express.
// Așa interfața și serverul par să fie pe aceeași adresă.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
});
