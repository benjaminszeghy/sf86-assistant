# Contributing a form section

Each SF-86 section is one TypeScript file in `src/sections/` that exports a `SectionDef`. No UI code is needed: the renderer, progress tracking, timelines and review page all read the definition.

## Steps

1. Read the section in the form text. The full text of the SF-86 (Revised November 2016) is the source of truth for labels, branching and instructions.
2. Create `src/sections/sNN-short-name.ts` (for example `s19-foreign-contacts.ts`). Copy the shape of `s11-residence.ts` for a section with entries, or `s01-04-identity.ts` for a simple one.
3. In `src/sections/index.ts`, replace that section's `stub(...)` with your import. Keep form order. Only touch your own lines there.
4. Add a test in `tests/` covering at least: an untouched section is `not-started`, answering every gate NO makes it `done`, and one YES path with an entry.
5. Run `npm test` and `npm run build`. Both must pass.

## Conventions

- **Wording.** `label` is the form's own wording, shortened only when it is very long. Put the full question in `help.form`.
- **Tooltips.** `help.form` is quoted verbatim from the form (instructions, definitions, "Complete the following if..." text). `help.note` is a short plain-language explanation in our words. Never invent requirements.
- **Gates.** Yes/no questions that open entries use `gate(id, label, help)` and the entries use `showIf: isYes(id)`. Answering NO must leave nothing else required.
- **Lists.** Every repeatable part of the form is a `list` with no `max` (unless the form fixes the number, like Section 16's three people). Give each list an `itemLabel` and a `summary` so collapsed cards read well, e.g. `joinSummary(rangeText(e.dates), nameText(e.name))`.
- **Shared kits.** Use `name()`, `address()`, `apoPair()`, `phoneTrio()`, `daterange` fields with `precision: 'month'` and the `Est.`/`Present` built in, and `naLabel: "I don't know"` / `'Not applicable'` where the form offers those boxes.
- **Amounts.** `{ kind: 'money', id, label, allowEst: true }` adds the form's "Est." box (stored as `"<id>:est"`). For irregular plurals set `itemLabelPlural` on lists (e.g. `'countries'`).
- **At least one of.** A `group` with `requireAny: 'Provide at least one telephone number.'` counts as one required item answered by any of its children (Section 7's phones).
- **Sensitive values.** SSNs use `kind: 'ssn'`. Passport, alien registration, naturalization and other document numbers get `sensitive: true`.
- **Lookbacks.** Set `lookback` ("7 years", "10 years", "Ever") for the tab. Timeline sections add a `coverage` rule.
- **Ids.** camelCase, stable once released. Ids must be unique within their scope, including fields inside `group`s, and never contain `:`. Adding fields or options is always safe (run `npm run fixtures:freeze` afterwards). Renaming or removing a field, list, section or option value, or changing a field's kind, needs a migration: read [docs/DATA-COMPATIBILITY.md](docs/DATA-COMPATIBILITY.md). `tests/compat.test.ts` fails until you add one.
- **People.** Every `name()` field appears on the Contacts page and in the same-person checks. Add `person: 'self'` for the applicant's own names (passports, documents), `person: 'alias'` for another name of a person already listed, and otherwise `role` ("Residence verifier") and `contactFields` (ids of that person's address, phone and email fields in the same entry).
- **Conditions** are plain functions of `ctx` (`ctx.scope`, `ctx.section`, `ctx.all`, `ctx.asOf`). Use the helpers in `common.ts` (`isYes`, `isOneOf`, `hasChecked`, `isForeign`, `withinLastYears`, `and`) and add new reusable ones there.

## Don't

- Don't edit shared UI, engine or store code in a section PR. If a section needs a new field kind or behavior, open a separate small PR for it first, or describe it in your PR.
- Don't add runtime dependencies or anything that makes network requests.
