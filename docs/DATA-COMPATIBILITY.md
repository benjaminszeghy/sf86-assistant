# Keeping saved answers working

People fill in the SF-86 over days or weeks. Their answers live in this browser's `localStorage` and in JSON files they download. Every future version of the app must open both, without losing or misreading anything. This page says how.

## How saved data is shaped

```json
{
  "app": "sf86-assistant",
  "schemaVersion": 1,
  "formRevision": "SF-86 Revised November 2016 (OMB 3206-0005)",
  "savedAt": "2026-12-11T18:00:00.000Z",
  "includesSensitive": false,
  "settings": { "asOf": "2027-01-15" },
  "answers": {
    "11": {
      "residences": [
        { "_id": "k3j9x0aa1b2c", "dates": { "from": "2020-02", "present": true }, "address": { "city": "Denver" } }
      ]
    }
  }
}
```

- `answers[sectionId][fieldId]`. Groups don't add a level. Lists are arrays of entries, each with a stable `_id`.
- Companion keys sit beside a field: `"<id>:na"` (the Not applicable / I don't know box), `"<id>:est"` (Est. on amounts), and `"<id>:legacy"` (see below).
- App metadata lives beside answers too: `"<id>:note"` and `"_note"` hold notes and flags (`src/store/notes.ts`), and `_id` identifies list entries. Keys starting with `_` and companion keys are never answers.
- `localStorage` uses the key `sf86-assistant:v1` and the same `schemaVersion` + `answers` shape. **Never change that key**, even when the schema version changes; the version inside the data is what matters.

## What happens when data is loaded

Both `loadState` (localStorage) and `parseImport` (uploaded file) run the same pipeline in `src/store/`:

1. **Version check.** A file from a newer schema version is refused with a clear message. Stored data from a newer version (a stale tab left open across an update) is copied to a `sf86-assistant:backup:<time>` key before anything else happens.
2. **Migrate** (`compat.ts`, `MIGRATIONS`). Each migration upgrades one version to the next. They run in order from the data's version to `SCHEMA_VERSION`.
3. **Conform** (`conformAnswers`). Protects the renderer from anything the migrations missed. A value whose shape doesn't fit its field's kind is moved aside to `"<id>:legacy"`: it is kept in storage and downloads but never shown, so a later migration can still rescue it. Numbers in text fields become strings. List entries without a unique `_id` get one. Unknown sections and keys are kept untouched, so data from a newer version survives a round trip through an older one.
4. If reading `localStorage` fails for any reason, the raw text is copied to a backup key first, so the next autosave can't destroy it.

## Designing for forward compatibility

Older copies of the app keep running in open tabs, and their autosave writes over newer data. Everything new should survive that:

- **Answers.** Unknown sections and keys are kept as they are (step 3 above), so new fields, companion keys (`"<id>:<suffix>"`) and `_`-prefixed metadata survive an older version. Put new per-question data there, as notes do.
- **Settings.** Every reader spreads the stored settings object, so unknown settings keys survive too. Add new preferences as optional settings keys, never as new top-level keys in storage (an older version would drop those).
- **Files.** Downloads carry `answers` whole and a small `settings` object (`asOf`, `gathered`). Add new settings to `exportSettings` and accept them defensively in `parseImport`.
- **Readers** of new data must treat any value as possibly missing or malformed (see `readNote`).

## Changing the schema

| Change | Safe without a migration? |
|---|---|
| Add a field, list, section or option | Yes. Run `npm run fixtures:freeze` so the new keys are covered. |
| Change a label, help text, `showIf`, `required`, order, width | Yes. Nothing stored changes. |
| Rename a field id, list id or section id | **No** |
| Remove a field or option, or rename an option `value` | **No** |
| Change a field's `kind` (e.g. text to date) or a value's shape | **No** |
| Move a field into or out of a list | **No** |

For a "No" change:

1. Make the schema change.
2. In `src/store/compat.ts`, bump `SCHEMA_VERSION` by one and append a migration with `from` set to the old version. Use the helpers: `renameField`, `renameOption`, `mapField`, `renameSection`, `forEachScope`. Migrations must be idempotent.
3. For a removed field, decide on purpose: map it into its replacement, or leave it in place (it stays in the data as an unknown key and does no harm).
4. Run `npm run fixtures:freeze`. This writes `tests/fixtures/saved/v<new>.json`. **Never edit or regenerate an older `v<N>.json`**: those are what real users have saved.
5. Run `npm test`.

`tests/compat.test.ts` enforces this. It loads every frozen fixture through the real import and storage code and fails if any saved key no longer maps to a current field of the right kind and option, if anything is set aside, if the engine throws, or if a download or storage round trip changes the data. It also fails if a field or option in the current schema is missing from the latest fixture, and `fixtures:freeze` refuses to overwrite the current version's fixture when the change would break it.

## When OPM revises the form

A new SF-86 revision is the biggest change this app will face. Treat it as a schema version (or several): map renumbered sections with `renameSection`, carry answers forward where the question is the same, and leave the rest in place for the user to review. Update `FORM_REVISION` in `persistence.ts`.
