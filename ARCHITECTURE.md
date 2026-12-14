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
    walk.ts              Walks answers with the schema; jump links (#/section/11?at=residences.2.address)
    people.ts            Everyone named on the form, merged by name (Contacts page)
    checks.ts            Cross-section consistency hints ("worth a second look")
    documents.ts         Documents-to-gather checklist built from answers
  store/
    persistence.ts       localStorage, JSON export/import, sensitive-field stripping
    compat.ts            Schema version, migrations, conforming old data (docs/DATA-COMPATIBILITY.md)
    store.ts             In-memory state, setValue(path), autosave, useAppState()
    notes.ts             Notes and mark-for-later flags stored beside answers
  ui/
    App.tsx              Layout and hash routing (#/section/11, #/review, #/about)
    TopBar.tsx           Progress bar, Trust this browser, Download/Upload, Settings
    SideNav.tsx          Section tabs with status badges
    SectionPage.tsx      Section header, instructions, timelines, fields, prev/next
    Fields.tsx           Renderer for every field kind, repeatable entry cards
    Timeline.tsx         SVG coverage chart with clickable gaps
    HelpTip.tsx          Info popover with quoted form text
    Pages.tsx            Review/print (with copy buttons), About, privacy notice
    Notes.tsx            Note button/box on every question, and the Notes page
    Contacts.tsx         Contacts page
    Documents.tsx        Documents to gather page
    Hints.tsx            "Worth a second look" box (review and section pages)
    Backup.tsx           Backup reminder, download, storage persistence status
    styles.css           All styles (CSS custom properties, print styles)
tests/                   Vitest unit tests for engine and store
  fixtures/saved/        Frozen downloads from every schema version (never edit old ones)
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

## Tools across sections

- **Jump links.** `jumpHref(sectionId, path)` builds `#/section/<id>?at=<index path>`, the same paths completion issues use. `SectionPage` expands the entries on the way (`resolveTarget` in `Fields.tsx`), scrolls, focuses and flashes the field.
- **Notes.** `"<fieldId>:note"` beside a field, or `"_note"` on a section or entry, holding `{ flagged?, text?, updatedAt? }`. They never count toward progress. See `store/notes.ts`.
- **Contacts and checks.** `collectPeople` reads every visible `name` field. Mark your own names `person: 'self'` and another name of a listed person `person: 'alias'`; give `role` and `contactFields` for a better Contacts card. `checks.ts` holds a list of small check functions; each returns hints with links and must tolerate any missing data. Hints never change status or progress.
- **Documents.** `documentsToGather(answers)` returns items with stable ids; ticked ids are kept in `settings.gathered`.
- **Backups.** `settings.startedAt` and `settings.lastBackupAt` drive the reminder (`backupDue`). Downloading or uploading a file counts as a backup.

## Privacy

- No network requests with user data. The production build carries a Content-Security-Policy with `connect-src 'none'`.
- Answers autosave to `localStorage` (key `sf86-assistant:v1`).
- Fields with `kind: 'ssn'` or `sensitive: true` are grayed out unless **Trust this browser** is on, are never written to storage while it is off, and are excluded from JSON downloads unless the user picks "including sensitive numbers".
