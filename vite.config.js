import { defineConfig } from 'vite';
// Relative base so it works at username.github.io/montecito-game/
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
