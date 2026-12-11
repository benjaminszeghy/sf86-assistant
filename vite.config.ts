import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

// Strict Content-Security-Policy for the production build. Everything is denied
// by default; the page may load only its own script and stylesheet, and may not
// open any network connection (fetch, XHR, WebSocket, beacons), submit forms,
// load images or fonts from anywhere, or embed frames. Answers cannot leave the
// browser through the page itself. scripts/check-dist.mjs verifies this in CI.
const csp: Plugin = {
  name: 'sf86-csp',
  apply: 'build',
  transformIndexHtml(html) {
    const policy = [
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      "img-src data:",
      "connect-src 'none'",
      "form-action 'none'",
      "base-uri 'none'",
      "object-src 'none'",
      "frame-src 'none'",
      "worker-src 'none'",
      "manifest-src 'none'",
    ].join('; ');
    return html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
    );
  },
};

export default defineConfig({
  base: '/sf86-assistant/',
  plugins: [preact(), csp],
  // No module-preload polyfill: it is the only fetch() call Vite would add to the bundle.
  build: { modulePreload: { polyfill: false } },
  test: { environment: 'node' },
} as never);
