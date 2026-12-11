import { describe, expect, it } from 'vitest';
import { sections } from '../src/sections';
import { evaluateSection } from '../src/engine/completion';
import { parseImport, SCHEMA_VERSION } from '../src/store/persistence';
import { fillEverything, unknownAnswerPaths } from '../src/store/compat';

// Raw text, exactly as a person would upload it.
const raw = import.meta.glob<string>('./fixtures/export-v*.json', { eager: true, query: '?raw', import: 'default' });
const fixtures = Object.keys(raw).map((p) => p.replace('./fixtures/', ''));

describe('saved files from earlier versions still load', () => {
  it('has a frozen fixture for the current schema version', () => {
    expect(fixtures).toContain(`export-v${SCHEMA_VERSION}.json`);
  });

  for (const name of fixtures) {
    it(`${name}: every answer maps onto the current form after migrate()`, () => {
      const file = parseImport(raw[`./fixtures/${name}`]);
      const unknown = unknownAnswerPaths(file.answers, sections);
      // If this fails, a section id, field id or option value changed. Old answers at
      // these paths would be silently dropped. Keep the old id, or add a step to
      // migrate() in src/store/persistence.ts and bump SCHEMA_VERSION.
      expect(unknown).toEqual([]);
      for (const s of sections) expect(() => evaluateSection(s, file.answers, { asOf: new Date(2026, 11, 11), trusted: true })).not.toThrow();
    });
  }

  it('the current schema covers itself (sanity check of the checker)', () => {
    expect(unknownAnswerPaths(fillEverything(sections), sections)).toEqual([]);
  });

  it('the checker catches a renamed field', () => {
    const answers = fillEverything(sections);
    answers['11'] = { ...answers['11'], residencez: answers['11'].residences };
    expect(unknownAnswerPaths(answers, sections)).toContain('11.residencez');
  });
});
