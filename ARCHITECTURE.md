# Architecture

SF86 Assistant is a static, client-only app: Vite + TypeScript + Preact, no backend. It is **schema-driven**: each form section is a data file, and one generic renderer and engine handle every section.

```
src/
  schema/types.ts        Section schema: field kinds, value shapes, coverage rules
  schema/places.ts       U.S. states/territories (form location codes), APO codes, countries
  sections/
    index.ts             Registry of all sections in form order (drafts are stubs)
    common.ts            Shared helpers: conditions, gate(), name(), address(), apoPair(), phoneTrio(), summaries
    s01-04-identity.ts   Sections 1-4 (worked examples of simple sections)
    s11-residence.ts     Section 11 (worked example of a timeline section)
  engine/
    dates.ts             Month arithmetic and date formatting
    coverage.ts          Lookback windows, gap and overlap detection
    completion.ts        Per-section status, issues, overall progress
  store/
    persistence.ts       localStorage, JSON export/import, sensitive-field stripping, migrations
    store.ts             In-memory state, setValue(path), autosave, useAppState()
  ui/
    App.tsx              Layout and hash routing (#/section/11, #/review, #/about)
    TopBar.tsx           Progress bar, Trust this browser, Download/Upload, Settings
    SideNav.tsx          Section tabs with status badges
    SectionPage.tsx      Section header, instructions, timelines, fields, prev/next
    Fields.tsx           Renderer for every field kind, repeatable entry cards
    Timeline.tsx         SVG coverage chart with clickable gaps
    HelpTip.tsx          Info popover with quoted form text
    Pages.tsx            Review/print, About, privacy notice
    styles.css           All styles (CSS custom properties, print styles)
tests/                   Vitest unit tests for engine and store
```

## Data model

- All answers live in one object: `answers[sectionId][fieldId]`.
- Groups (`kind: 'group'`) share their parent's scope, so their field ids must be unique within that scope.
- Lists (`kind: 'list'`) store an array of entry objects. Every entry has a stable `_id`; UI paths address entries by `_id`, never by index.
- "Not applicable" / "I don't know" checkboxes (`naLabel`) store `"<fieldId>:na": true` next to the field.
- Value shapes for composite fields (`DateValue`, `DateRangeValue`, `NameValue`, `AddressValue`, `PhoneValue`) are defined at the end of `schema/types.ts`. Month dates are `"YYYY-MM"`, full dates `"YYYY-MM-DD"`.

## Completion and progress

`engine/completion.ts` walks a section's visible fields (respecting `showIf`) and counts required fields answered. A section is:

- **not started**: nothing entered;
- **in progress**: some required items unanswered;
- **needs attention**: a validation problem or a coverage gap;
- **done**: every visible required item answered and every coverage rule satisfied;
- **draft**: not built yet, shown in the tabs but excluded from progress.

The progress bar weights each live section equally.

## Coverage (timelines)

A section declares `coverage: [{ list, range, years, from18?, label }]`. The engine merges the entries' date ranges over the lookback window (today, or the planned submission date from Settings) and reports gaps. `from18` applies the form rule "do not list before your 18th birthday unless needed to show N years" using Section 2's date of birth. `SectionPage` draws one `Timeline` per rule automatically. `informational: true` draws the chart without requiring continuity (Section 12); `nested: [{ list, range }]` also counts date ranges inside each entry (13A additional periods).

## Privacy

- No network requests with user data. The production build carries a Content-Security-Policy with `connect-src 'none'`.
- Answers autosave to `localStorage` (key `sf86-assistant:v1`).
- Fields with `kind: 'ssn'` or `sensitive: true` are grayed out unless **Trust this browser** is on, are never written to storage while it is off, and are excluded from JSON downloads unless the user picks "including sensitive numbers".

## Compatibility of saved files

Field ids are the storage format. Never rename or remove one without adding a step to `migrate()` in `store/persistence.ts` and bumping `SCHEMA_VERSION`. `tests/compat.test.ts` loads a frozen version-1 download (`tests/fixtures/export-v1-2026-12.json`, every field filled) and fails if any stored key no longer matches a field. Do not edit that fixture; add a new one per schema version instead.
