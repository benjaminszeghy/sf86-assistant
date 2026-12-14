# SF86 Assistant

A free, open-source helper for preparing the **SF-86, Questionnaire for National Security Positions** (Revised November 2016, OMB No. 3206-0005).

**Use it:** https://benjaminszeghy.github.io/sf86-assistant/

- **Organized like the form.** One side tab per form section, with a status badge (not started, in progress, done, needs attention) and an overall progress bar.
- **Lookback timelines.** Residence, school and employment history are drawn on a timeline over the required lookback, with gaps highlighted. Click a gap to add an entry for it.
- **The form's own instructions, inline.** Every section and many fields have an info button quoting the SF-86 instructions, plus a plain-language note.
- **Unlimited entries** wherever the form repeats (residences, jobs, foreign contacts, travel, and so on).
- **Tools across sections.** Notes and "mark for later" flags on any question, a Contacts page of everyone you named, "worth a second look" consistency checks (like a reference who is also a relative), a documents-to-gather checklist, copy buttons for typing into e-App, and links from every unfinished item straight to its field.
- **Private by design.** No server, no accounts, no analytics. Answers autosave to this browser's local storage and can be downloaded or uploaded as JSON, with a reminder to keep a copy. Social Security and document numbers stay grayed out unless you turn on **Trust this browser**. See [docs/PRIVACY.md](docs/PRIVACY.md) for exactly what is stored and how to verify it yourself.

SF86 Assistant is not affiliated with OPM or DCSA, does not submit anything, and is not legal advice. Always follow the official form and your security office's instructions.

Made by Benny Szeghy: [bennyszeghy.com](https://bennyszeghy.com) · [GitHub](https://github.com/benjaminszeghy)

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # production build in dist/
npm run check:privacy  # after build: CSP, no outside resources, no network APIs; writes dist/SHA256SUMS.txt
```

Pushing to `main` runs the tests and deploys to GitHub Pages.

### Search and AI discoverability

`index.html` carries the page title, description, canonical URL, Open Graph/X preview tags and a schema.org `WebApplication` JSON-LD block, plus a plain-HTML description of the tool inside `#app` for crawlers that don't run JavaScript (`src/main.tsx` clears it before rendering). `public/` holds `sitemap.xml`, `llms.txt` (a summary for AI assistants) and `og-image.png` (the link-preview card). Keep the static description, `llms.txt` and this README in step when features change.

`robots.txt` only counts at the root of a domain (`benjaminszeghy.github.io/robots.txt`), which this project site doesn't control, so there is none here; with no robots.txt, every crawler is allowed.

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the app is put together and [CONTRIBUTING.md](CONTRIBUTING.md) for how to add or change a form section.

## License

[MIT](LICENSE)
