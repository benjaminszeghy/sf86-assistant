import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

// Strict Content-Security-Policy for the production build: no third-party
// scripts, no network connections. Answers can never leave the browser.
const csp: Plugin = {
  name: 'sf86-csp',
  apply: 'build',
  transformIndexHtml(html) {
    const policy = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'none'",
      "form-action 'none'",
      "base-uri 'self'",
      "object-src 'none'",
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
  test: { environment: 'node' },
} as never);
