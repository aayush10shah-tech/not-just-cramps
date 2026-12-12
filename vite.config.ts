import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { CSP } from './src/policy';

// The production build ships a Content-Security-Policy that allows no network requests at all
// (see src/policy.ts). Dev mode needs a websocket for hot reload, so the policy is added at build time.
const csp = (): Plugin => ({
  name: 'njc-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`,
    ),
});

export default defineConfig({
  base: './',
  plugins: [react(), csp()],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
});
