# SF86 Assistant

A free, open-source helper for preparing the **SF-86, Questionnaire for National Security Positions** (Revised November 2016, OMB No. 3206-0005).

**Use it:** https://benjaminszeghy.github.io/sf86-assistant/

- **Organized like the form.** One side tab per form section, with a status badge (not started, in progress, done, needs attention) and an overall progress bar.
- **Lookback timelines.** Residence, school and employment history are drawn on a timeline over the required lookback, with gaps highlighted. Click a gap to add an entry for it.
- **The form's own instructions, inline.** Every section and many fields have an info button quoting the SF-86 instructions, plus a plain-language note.
- **Unlimited entries** wherever the form repeats (residences, jobs, foreign contacts, travel, and so on).
- **Private by design.** No server, no accounts, no analytics. Answers autosave to this browser's local storage and can be downloaded or uploaded as JSON. Social Security and document numbers stay grayed out unless you turn on **Trust this browser**. See [docs/PRIVACY.md](docs/PRIVACY.md) for exactly what is stored and how to verify it yourself.

SF86 Assistant is not affiliated with OPM or DCSA, does not submit anything, and is not legal advice. Always follow the official form and your security office's instructions.

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # production build in dist/
npm run check:privacy  # after build: CSP, no outside resources, no network APIs; writes dist/SHA256SUMS.txt
```

Pushing to `main` runs the tests and deploys to GitHub Pages.

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the app is put together and [CONTRIBUTING.md](CONTRIBUTING.md) for how to add or change a form section.

## License

[MIT](LICENSE)
