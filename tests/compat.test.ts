/**
 * Saved-data compatibility. tests/fixtures/saved/v<N>.json are frozen
 * downloads made by schema version N with every field filled. They must keep
 * loading, losslessly, in every later version. See docs/DATA-COMPATIBILITY.md.
 *
 * After adding fields or options (no version bump), refresh the current
 * version's fixture with: npm run fixtures:freeze
 * That refuses to drop or change anything already frozen.
 */
import { describe, expect, it } from 'vitest';
import { evaluateSection, overallProgress } from '../src/engine/completion';
import { sections } from '../src/sections';
import type { Field } from '../src/schema/types';
import {
  conformAnswers,
  MIGRATIONS,
  migrate,
  renameField,
  renameOption,
  schemaProblems,
  scopeFields,
  SCHEMA_VERSION,
  type Answers,
} from '../src/store/compat';
import { BACKUP_PREFIX, buildExport, emptyState, loadState, parseImport, saveState, STORAGE_KEY, type ExportFile } from '../src/store/persistence';
import { sampleAnswers, variantCount } from './fixtures/sample';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const frozen = Object.entries(import.meta.glob<ExportFile[]>('./fixtures/saved/v*.json', { eager: true, import: 'default' }))
  .map(([path, files]) => ({ name: path.split('/').pop()!, version: Number(/v(\d+)\.json$/.exec(path)![1]), files }))
  .sort((a, b) => a.version - b.version);
const freezing = !!import.meta.env.FREEZE_FIXTURES;

function memStorage(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

function currentFixture(): ExportFile[] {
  const n = variantCount(sections);
  return Array.from({ length: n }, (_, k) => ({
    ...buildExport({ ...emptyState(), answers: sampleAnswers(sections, k), settings: { trusted: true, asOf: '2026-12-01' } }, sections, true),
    savedAt: '2026-12-11T00:00:00.000Z',
  }));
}

/** Every leaf path=value in answers, with list entries keyed by _id. */
function leaves(v: unknown, path = '', out = new Map<string, string>()): Map<string, string> {
  if (Array.isArray(v) && v.every((e) => e && typeof e === 'object' && '_id' in e)) {
    for (const e of v as Record<string, unknown>[]) leaves(e, `${path}[${e._id}]`, out);
  } else if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const [k, x] of Object.entries(v)) leaves(x, path ? `${path}.${k}` : k, out);
  } else out.set(path, JSON.stringify(v));
  return out;
}

describe('schema version and migrations', () => {
  it('migrations are contiguous and end at SCHEMA_VERSION', () => {
    MIGRATIONS.forEach((m, i) => expect(m.from).toBe(i + 1));
    expect(1 + MIGRATIONS.length).toBe(SCHEMA_VERSION);
  });
  it.skipIf(freezing)('has a frozen fixture for every schema version', () => {
    const have = frozen.map((f) => f.version);
    for (let v = 1; v <= SCHEMA_VERSION; v++) expect(have, `missing tests/fixtures/saved/v${v}.json`).toContain(v);
  });
  it('field ids are unique per scope and never use reserved characters', () => {
    const check = (fields: Field[], where: string) => {
      const ids = scopeFields(fields).map((f) => f.id);
      const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
      expect(dup, `duplicate ids in ${where}`).toEqual([]);
      for (const id of ids) expect(id === '_id' || id.includes(':'), `bad id ${where}.${id}`).toBe(false);
      for (const f of scopeFields(fields)) if (f.kind === 'list') check(f.fields, `${where}.${f.id}`);
    };
    for (const s of sections) check(s.fields, s.id);
    const sids = sections.map((s) => s.id);
    expect(new Set(sids).size).toBe(sids.length);
  });
});

describe.each(frozen)('frozen fixture $name', ({ version, files }: (typeof frozen)[number]) => {
  it.each(files.map((f, i) => [i, f] as const))('variant %i loads with nothing lost or misread', (_i, file) => {
    expect(file.schemaVersion).toBe(version);
    const parsed = parseImport(JSON.stringify(file));
    // After migration, every stored key is a current field of the right shape and option.
    expect(schemaProblems(parsed.answers, sections)).toEqual([]);
    // Conforming changed nothing (nothing set aside as :legacy).
    expect(conformAnswers(parsed.answers, sections)).toEqual(parsed.answers);
    // Nothing was dropped: same number of stored values before and after.
    expect(leaves(parsed.answers).size).toBe(leaves(migrate(file.answers, version)).size);
    // Engine runs on it.
    for (const s of sections) expect(() => evaluateSection(s, parsed.answers, opts)).not.toThrow();
    expect(() => overallProgress(sections.map((s) => evaluateSection(s, parsed.answers, opts)))).not.toThrow();
    // Round trip through download and localStorage is lossless.
    const again = parseImport(JSON.stringify(buildExport({ ...emptyState(), answers: parsed.answers, settings: { trusted: true } }, sections, true)));
    expect(again.answers).toEqual(parsed.answers);
    const store = memStorage();
    saveState({ answers: parsed.answers, settings: { trusted: true } }, sections, store);
    expect(loadState(store).answers).toEqual(parsed.answers);
  });
});

describe('current schema is fully covered by the latest fixture', () => {
  it('every current field and option appears in the frozen fixture for this version', () => {
    if (freezing) return;
    const latest = frozen.find((f) => f.version === SCHEMA_VERSION);
    expect(latest, `missing tests/fixtures/saved/v${SCHEMA_VERSION}.json: run npm run fixtures:freeze`).toBeDefined();
    if (!latest) return;
    const have = new Set<string>();
    for (const f of latest.files) for (const k of leaves(f.answers).keys()) have.add(k.replace(/\[[^\]]+\]/g, '[]'));
    const missing: string[] = [];
    for (const f of currentFixture()) {
      for (const k of leaves(f.answers).keys()) {
        const shape = k.replace(/\[[^\]]+\]/g, '[]');
        if (!have.has(shape)) missing.push(shape);
      }
    }
    expect([...new Set(missing)], 'new fields or options are not frozen yet: run npm run fixtures:freeze').toEqual([]);
  });

  it.runIf(freezing)('freeze the current version fixture', async () => {
    const fs = (await import('node:fs' as string)) as { writeFileSync: (p: URL, d: string) => void };
    const path = new URL(`./fixtures/saved/v${SCHEMA_VERSION}.json`, import.meta.url);
    const next = currentFixture();
    const existing = frozen.find((f) => f.version === SCHEMA_VERSION);
    if (existing) {
      // Refreshing is only for additions. If what is frozen no longer fits the
      // schema, something was renamed, removed or changed kind: that needs a
      // migration and a SCHEMA_VERSION bump, and this file must stay as it is.
      for (const o of existing.files) {
        expect(schemaProblems(o.answers, sections), 'Add a migration and bump SCHEMA_VERSION instead.').toEqual([]);
      }
    }
    fs.writeFileSync(path, JSON.stringify(next) + '\n');
  });
});

describe('conformAnswers keeps bad shapes out of the renderer without losing them', () => {
  const s11 = sections.find((s) => s.id === '11')!;
  it('moves mismatched values aside and repairs list ids', () => {
    const bad: Answers = {
      '11': {
        residences: [{ dates: 'last year' }, 'stray', { _id: 'a' }, { _id: 'a' }],
        unknownFromNewerVersion: 42,
      },
      '99': { keep: true },
    };
    const out = conformAnswers(bad, [s11]);
    const res = out['11'].residences as Record<string, unknown>[];
    expect(res).toHaveLength(3);
    expect(res[0]['dates:legacy']).toBe('last year');
    expect(res[0].dates).toBeUndefined();
    expect(new Set(res.map((e) => e._id)).size).toBe(3);
    expect(out['11']['residences:legacy']).toBe('stray');
    expect(out['11'].unknownFromNewerVersion).toBe(42);
    expect(out['99']).toEqual({ keep: true });
    expect(() => evaluateSection(s11, out, opts)).not.toThrow();
  });
  it('turns numbers in text fields into strings', () => {
    const s1 = sections.find((s) => s.id === '7')!;
    const textField = scopeFields(s1.fields).find((f) => f.kind === 'text' || f.kind === 'email')!;
    const out = conformAnswers({ '7': { [textField.id]: 5 } }, [s1]);
    expect(out['7'][textField.id]).toBe('5');
  });
});

describe('migration helpers', () => {
  it('renameField moves companions inside lists and is idempotent', () => {
    const a: Answers = { '11': { residences: [{ _id: 'x', addr: { city: 'A' }, 'addr:na': true }] } };
    const once = renameField(structuredClone(a), '11', ['residences', 'addr'], 'address');
    expect(once).toEqual({ '11': { residences: [{ _id: 'x', address: { city: 'A' }, 'address:na': true }] } });
    expect(renameField(structuredClone(once), '11', ['residences', 'addr'], 'address')).toEqual(once);
  });
  it('renameOption maps radio and checkbox values', () => {
    const a: Answers = { '9': { status: 'old', boxes: ['old', 'other'] } };
    renameOption(a, '9', ['status'], 'old', 'new');
    renameOption(a, '9', ['boxes'], 'old', 'new');
    expect(a['9']).toEqual({ status: 'new', boxes: ['new', 'other'] });
  });
});

describe('localStorage safety', () => {
  it('keeps a backup instead of losing unreadable data', () => {
    const store = memStorage({ [STORAGE_KEY]: '{not json' });
    expect(loadState(store).answers).toEqual({});
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i)!);
    const b = keys.find((k) => k.startsWith(BACKUP_PREFIX))!;
    expect(store.getItem(b)).toBe('{not json');
  });
  it('backs up data written by a newer version before touching it', () => {
    const raw = JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1, answers: { '1': { future: 'x' } }, settings: {} });
    const store = memStorage({ [STORAGE_KEY]: raw });
    const st = loadState(store);
    expect(st.answers['1'].future).toBe('x'); // unknown keys kept
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i)!);
    expect(keys.some((k) => k.startsWith(BACKUP_PREFIX))).toBe(true);
  });
  it('refuses downloads from a newer version with a clear message', () => {
    expect(() => parseImport(JSON.stringify({ app: 'sf86-assistant', schemaVersion: SCHEMA_VERSION + 1, answers: {} }))).toThrow(/newer version/);
  });
});
