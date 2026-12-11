// Privacy check for the production build (run after `npm run build`; CI runs it before deploying).
//
// Fails if the built page could load anything from another origin, lost its
// Content-Security-Policy, or contains a browser API that sends data over the
// network. Then writes dist/SHA256SUMS.txt so anyone can compare the live site
// with a build made from the same commit (see docs/PRIVACY.md).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const fail = (msg) => {
  console.error(`check-dist: ${msg}`);
  process.exitCode = 1;
};

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name !== 'SHA256SUMS.txt') files.push(p);
  }
})(dist);

// 1. index.html: CSP present and strict; every script/style is our own file.
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
if (!csp) fail('index.html has no Content-Security-Policy meta tag.');
else {
  for (const d of ["default-src 'none'", "connect-src 'none'", "form-action 'none'", "script-src 'self'"]) {
    if (!csp.includes(d)) fail(`CSP is missing "${d}".`);
  }
  if (/https?:|\*|'unsafe-/.test(csp)) fail(`CSP allows other origins or unsafe sources: ${csp}`);
}
for (const [, attr, url] of html.matchAll(/\b(src|href)="([^"]*)"/g)) {
  if (!(url.startsWith('/sf86-assistant/') || url.startsWith('data:'))) fail(`index.html ${attr}="${url}" is not a local file.`);
}
if (/<iframe|<object|<embed/i.test(html)) fail('index.html embeds other content.');

// 2. Bundles: no network-sending APIs, no remote imports.
const forbidden = [
  /\bfetch\(/, /XMLHttpRequest/, /sendBeacon/, /\bWebSocket\b/, /\bEventSource\b/, /serviceWorker/,
  /RTCPeerConnection/, /\bnew Worker\b/, /importScripts/, /\bimport\(\s*["'`]https?:/, /document\.cookie/,
];
for (const f of files.filter((f) => /\.(js|css)$/.test(f))) {
  const text = readFileSync(f, 'utf8');
  for (const re of forbidden) if (re.test(text)) fail(`${relative(dist, f)} contains ${re}.`);
  if (f.endsWith('.css') && /url\(\s*["']?(https?:)?\/\//.test(text)) fail(`${relative(dist, f)} loads a remote url().`);
}

// 3. Hashes of everything that is served.
const lines = files
  .sort()
  .map((f) => `${createHash('sha256').update(readFileSync(f)).digest('hex')}  ${relative(dist, f)}`);
const commit = process.env.GITHUB_SHA ? `# commit ${process.env.GITHUB_SHA}\n` : '';
writeFileSync(join(dist, 'SHA256SUMS.txt'), `${commit}${lines.join('\n')}\n`);

if (process.exitCode) console.error('check-dist: FAILED');
else console.log(`check-dist: OK (${files.length} files checked)\n${commit}${lines.join('\n')}`);
