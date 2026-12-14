# Privacy: what SF86 Assistant does with your answers, and how to check

SF-86 answers are some of the most sensitive personal information a person writes down. This page says exactly what the app does with them and how anyone can verify it without trusting us.

## What happens to your data

| Where | What | When it is removed |
|---|---|---|
| Page memory | Everything you type, while the tab is open. | When the tab closes. |
| `localStorage`, key `sf86-assistant:v1` | Your answers, your notes and flags, and settings (including when you last downloaded a copy and which documents you ticked off), saved about half a second after each change. SSNs and passport/document numbers are saved **only** while *Trust this browser* is on. | *Settings → Clear my data*, or clearing site data in the browser. Turning *Trust this browser* off removes the sensitive numbers from memory and storage immediately. |
| A JSON file you download | Your answers and notes, your planned submission date and ticked-off documents. Sensitive numbers are included only if you choose *Download JSON including sensitive numbers*, which appears only while the browser is trusted. | You delete the file. The app cannot. |
| Your clipboard | Only the value you click a copy button for on the review page (with *Show copy buttons* on), so you can paste it into e-App. | When you copy something else. |
| A printout or "Save as PDF" | What the review page shows. Sensitive numbers print as "(enter in e-App)" unless the browser is trusted. | You delete or shred it. |

Nothing else: no cookies, no IndexedDB, no service worker, no server, no accounts, no analytics, no fonts, images or scripts from other sites. Uploading a JSON file reads it inside the page; it is never sent anywhere. If the browser is not trusted, sensitive numbers in an uploaded file are dropped.

*Ask the browser to keep my answers* (backup reminder and Settings) calls the browser's `navigator.storage.persist()`, which only asks the browser not to clear this site's storage on its own. It sends nothing anywhere. Browsers can otherwise clear site data by themselves: Safari, for example, deletes it after 7 days without a visit, which is why the app reminds you to download a copy.

Spellcheck is turned off, because some browsers' enhanced spellcheck sends typed text to the browser maker. The app refuses to run inside another site's frame.

**What the app cannot protect against:** anyone else using the same browser profile, malware or browser extensions on the device (extensions can read any page), and copies of JSON files or printouts. GitHub Pages hosts the site, so GitHub sees the IP address that loaded the page, as any web host would; it never sees what you type.

## How it is enforced

1. **Content-Security-Policy** in `index.html` (added at build time by `vite.config.ts`):
   `default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'`.
   The browser itself blocks every `fetch`, XHR, WebSocket, beacon, form submission, and every script, style, image, font or frame from anywhere but the page's own two files. Even a bug or a compromised dependency could not send your answers out through the page.
2. **One runtime dependency**, [Preact](https://preactjs.com/), bundled into the app's own JS file. Build tools (Vite, TypeScript, Vitest) are not shipped.
3. **Automated checks** on every push and pull request:
   - `tests/privacy.test.ts` fails if any source file uses a network API (`fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, …), `innerHTML`, `eval` or a remote import, and tests that sensitive numbers are forgotten when trust is turned off.
   - `scripts/check-dist.mjs` fails the deploy if the built page lost its CSP, loads anything from another origin, or contains a network API, then writes `SHA256SUMS.txt`.
     The only outside URLs `index.html` may contain are plain `<a>` links (which open only when clicked), the canonical link to the live site (never fetched by browsers), and the search-engine metadata (Open Graph tags and the `application/ld+json` block, which are read by crawlers and link-preview services, never loaded or executed by the page). Any other inline `<script>` fails the check.
4. **Pinned build pipeline.** GitHub Actions are pinned to commit SHAs, `npm ci` installs exactly what `package-lock.json` lists (with integrity hashes), and only the deploy job can publish.

## Verify it yourself

No technical skills needed:

- **Offline test.** Load the site, then turn off Wi-Fi. Keep working: everything still works, because the app never talks to the network.
- **Network tab.** Press F12 → Network, reload, then fill in some answers. You will see the page, one `.js` and one `.css` file, and nothing after that.
- **Storage.** F12 → Application (Chrome/Edge) or Storage (Firefox) → Local storage: one key, `sf86-assistant:v1`. *Clear my data* empties it.

For developers, check that the live site is exactly this source code. The build is reproducible: building the same commit with the same lockfile gives byte-identical files (checked by building twice; if your hashes differ, compare Node versions first).

```sh
# 1. What is live, and from which commit
curl -s https://benjaminszeghy.github.io/sf86-assistant/SHA256SUMS.txt

# 2. Build that commit yourself (Node 22)
git clone https://github.com/benjaminszeghy/sf86-assistant && cd sf86-assistant
git checkout <commit from step 1>
npm ci && npm run build && npm run check:privacy   # prints the same hashes

# 3. Or hash the live files directly
curl -s https://benjaminszeghy.github.io/sf86-assistant/ | sha256sum
curl -s https://benjaminszeghy.github.io/sf86-assistant/assets/<file>.js | sha256sum
```

You can also run your own build locally (`npx vite preview` after building) and never use the hosted copy at all.

## Reporting a problem

Open an issue on GitHub. Please do not include any real SF-86 answers in it.
