/**
 * Forward-compatibility guard. The fixture is a JSON download made by schema
 * version 1 (December 2026), with every field filled. NEVER edit it: it stands
 * for files people already have on disk. If a field id is renamed or removed,
 * these tests fail until migrate() in store/persistence.ts maps the old data.
 */
import { describe, expect, it } from 'vitest';
import { sections } from '../src/sections';
import type { Field, Scope } from '../src/schema/types';
import { evaluateSection } from '../src/engine/completion';
import { parseImport } from '../src/store/persistence';

import fixture from './fixtures/export-v1-2026-12.json';

const raw = JSON.stringify(fixture);
const opts = { asOf: new Date(2026, 11, 11), trusted: true };

/** Keys in a stored scope that no field in the current schema reads. */
function orphans(scope: Scope, fields: Field[], path: string, out: string[]) {
  const known = new Map<string, Field>();
  const collect = (fs: Field[]) => fs.forEach((f) => (f.kind === 'group' ? collect(f.fields) : known.set(f.id, f)));
  collect(fields);
  for (const [key, value] of Object.entries(scope)) {
    if (key === '_id') continue;
    const base = key.replace(/:(na|est)$/, '');
    const f = known.get(base);
    if (!f) out.push(`${path}${key}`);
    else if (f.kind === 'list' && Array.isArray(value))
      value.forEach((e, i) => orphans(e as Scope, f.fields, `${path}${key}.${i}.`, out));
  }
}

describe('files saved by older versions', () => {
  const file = parseImport(raw);

  it('import without losing any answer', () => {
    expect(file.answers).toEqual(JSON.parse(raw).answers);
  });

  it('only use field ids the current schema still reads', () => {
    const out: string[] = [];
    for (const s of sections) orphans(file.answers[s.id] ?? {}, s.fields, `${s.id}:`, out);
    expect(out).toEqual([]);
  });

  it('evaluate in every section without errors', () => {
    for (const s of sections) expect(() => evaluateSection(s, file.answers, opts)).not.toThrow();
  });
});
