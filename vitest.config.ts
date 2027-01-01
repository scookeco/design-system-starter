import react from '@vitejs/plugin-react';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        // Unit tests: jsdom-free node tests and the jsdom component tests, as before.
        plugins: [react()],
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.{ts,tsx}'],
          exclude: ['tests/visual/**', 'fixtures/**', 'node_modules/**'],
          environment: 'node',
          setupFiles: ['tests/unit/setup.ts'],
        },
      },
      {
        // Interaction tests: every story with a play function, run in a real browser.
        plugins: [
          react(),
          storybookTest({
            configDir: resolve(import.meta.dirname, '.storybook'),
            storybookScript: 'npm run dev -- --ci',
            // Only stories with a play function (Storybook tags them `play-fn`): the render, axe and screenshot
            // runs already cover every story in Playwright.
            tags: { include: ['play-fn'] },
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
