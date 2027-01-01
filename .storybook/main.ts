import type { StorybookConfig } from '@storybook/react-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const config: StorybookConfig = {
  // docs/: Foundations and Guides pages, rendered as stories so the visual and axe suite covers them.
  stories: ['../docs/**/*.stories.@(ts|tsx)', '../src/**/*.stories.@(ts|tsx)', '../tests/visual/fixtures/*.stories.@(ts|tsx)'],
  // The standalone build has no service worker: its preview answers the mock API in the page (.storybook/standalone.ts),
  // so the addon's worker is left out there.
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', ...(process.env.STORYBOOK_STANDALONE === '1' ? [] : ['msw-storybook-addon'])],
  // The mock API's service worker (mockServiceWorker.js). Kept under .storybook so the library
  // build never copies it into dist/.
  staticDirs: ['./public'],
  framework: { name: '@storybook/react-vite', options: {} },
  // The standalone build (scripts/storybook-standalone.ts, STORYBOOK_STANDALONE=1) opens from file://,
  // where browsers refuse module chunks, linked stylesheets and fetch: one JS bundle and one CSS file
  // with no preload helper, so the script can inline them into the two HTML pages.
  viteFinal: (config) => {
    if (process.env.STORYBOOK_STANDALONE !== '1') return config;
    return {
      ...config,
      plugins: [...(config.plugins ?? []), viteSingleFile()],
      build: { ...config.build, cssCodeSplit: false, modulePreload: false, rolldownOptions: { ...config.build?.rolldownOptions, output: { codeSplitting: false } } },
    };
  },
  core: { disableTelemetry: true },
};

export default config;
