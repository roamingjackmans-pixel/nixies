import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.NX_PORT ?? 5191);

export default defineConfig({
  testDir: 'tests/e2e',
  // the world tour (every map, person, door and tamer) takes a long while: TOUR=1 npx playwright test tour
  testIgnore: [...(process.env.TOUR ? [] : [/tour/]), ...(process.env.PERF ? [] : [/perf/])],
  timeout: 240_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}/games/nixies/`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], browserName: 'chromium' }, testMatch: /phone/ },
  ],
  webServer: { command: `npx vite --port ${PORT} --strictPort`, url: `http://localhost:${PORT}/games/nixies/`, reuseExistingServer: true, timeout: 90_000 },
});
