/**
 * Writes tests/fixtures/export-v<SCHEMA_VERSION>.json: an export with every field answered.
 * Run once each time SCHEMA_VERSION goes up (npx vite-node scripts/make-compat-fixture.ts),
 * and commit the new file next to the old ones. Never edit or delete an old fixture:
 * they stand in for files people have already downloaded.
 */
import { writeFileSync, existsSync } from 'node:fs';
import { sections } from '../src/sections';
import { FORM_REVISION, SCHEMA_VERSION, type ExportFile } from '../src/store/persistence';
import { fillEverything } from '../src/store/compat';

const path = new URL(`../tests/fixtures/export-v${SCHEMA_VERSION}.json`, import.meta.url);
if (existsSync(path) && !process.argv.includes('--force')) {
  console.error(`${path.pathname} already exists. Old fixtures are frozen; bump SCHEMA_VERSION first.`);
  process.exit(1);
}
const file: ExportFile = {
  app: 'sf86-assistant',
  schemaVersion: SCHEMA_VERSION,
  formRevision: FORM_REVISION,
  savedAt: '2026-12-11T00:00:00.000Z',
  includesSensitive: true,
  answers: fillEverything(sections),
  settings: { asOf: '2026-12-11' },
};
writeFileSync(path, JSON.stringify(file, null, 2) + '\n');
console.log(`Wrote ${path.pathname}`);
