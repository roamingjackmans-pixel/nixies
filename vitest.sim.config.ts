import { defineConfig } from 'vitest/config';

// Slow or file-writing jobs run as tests: `npm run sheets` (art contact sheets into sheets/), `npm run balance`.
export default defineConfig({
  define: { __GAME_VERSION__: JSON.stringify('sim') },
  test: { include: ['tests/sim/**/*.sim.ts'], environment: 'node', testTimeout: 600_000 },
});
