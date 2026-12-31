import { defineConfig } from 'vitest/config';

// Tests run the engine and adapters only; keep the app's Vite plugins out of them.
export default defineConfig({ test: { include: ['test/**/*.test.ts'] } });
