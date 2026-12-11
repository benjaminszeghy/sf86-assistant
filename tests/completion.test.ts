import { describe, expect, it } from 'vitest';
import { evaluateSection, overallProgress } from '../src/engine/completion';
import { s01, s04 } from '../src/sections/s01-04-identity';
import { s11 } from '../src/sections/s11-residence';
import { sections } from '../src/sections';
import { buildExport, parseImport, stripSensitive, ImportError, emptyState } from '../src/store/persistence';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };

describe('evaluateSection', () => {
  it('marks an untouched section not started', () => {
    expect(evaluateSection(s01, {}, opts).status).toBe('not-started');
  });
  it('requires middle name or NMN', () => {
    const partial = evaluateSection(s01, { '1': { fullName: { last: 'Doe', first: 'Jane' } } }, opts);
    expect(partial.status).toBe('in-progress');
    const done = evaluateSection(s01, { '1': { fullName: { last: 'Doe', first: 'Jane', nmn: true } } }, opts);
    expect(done.status).toBe('done');
  });
  it('skips sensitive fields when the browser is not trusted', () => {
    const r = evaluateSection(s04, {}, { ...opts, trusted: false });
    expect(r.required).toBe(0);
    const t = evaluateSection(s04, { '4': { ssn: '123456789' } }, opts);
    expect(t.status).toBe('done');
  });
  it('asks for a verifier only for residences in the last 3 years', () => {
    const old = { _id: 'x', dates: { from: '2016-01', to: '2020-01' } };
    const recent = { _id: 'y', dates: { from: '2020-02', present: true } };
    const r = evaluateSection(s11, { '11': { residences: [recent, old] } }, opts);
    expect(r.issues.some((i) => i.path.startsWith('residences.0.verifierName'))).toBe(true);
    expect(r.issues.some((i) => i.path.startsWith('residences.1.verifierName'))).toBe(false);
    expect(r.coverage[0].gaps).toEqual([]);
  });
  it('flags coverage gaps as needing attention', () => {
    const r = evaluateSection(s11, { '11': { residences: [{ _id: 'y', dates: { from: '2024-01', present: true } }] } }, opts);
    expect(r.status).toBe('attention');
  });
  it('excludes draft sections from overall progress', () => {
    const reports = sections.map((s) => evaluateSection(s, {}, opts));
    const p = overallProgress(reports);
    expect(p.sectionsTotal).toBe(sections.filter((s) => !s.draft).length);
    expect(p.percent).toBe(0);
  });
});

describe('persistence', () => {
  const answers = { '4': { ssn: '123456789' }, '1': { fullName: { last: 'Doe' } } };
  it('strips sensitive values', () => {
    expect(stripSensitive(answers, sections)).toEqual({ '4': {}, '1': { fullName: { last: 'Doe' } } });
  });
  it('round-trips an export', () => {
    const state = { ...emptyState(), answers };
    const file = buildExport(state, sections, true);
    const back = parseImport(JSON.stringify(file));
    expect(back.answers).toEqual(answers);
    const safe = parseImport(JSON.stringify(buildExport(state, sections, false)));
    expect(safe.answers['4']).toEqual({});
  });
  it('rejects foreign files', () => {
    expect(() => parseImport('{"hello":1}')).toThrow(ImportError);
    expect(() => parseImport('not json')).toThrow(ImportError);
  });
});

describe('requireAny groups', () => {
  const def = {
    id: 'x',
    title: 'X',
    group: 'Identity' as const,
    fields: [
      {
        kind: 'group' as const,
        id: 'phones',
        label: 'Phones',
        requireAny: 'Provide at least one telephone number.',
        fields: [
          { kind: 'phone' as const, id: 'home', label: 'Home' },
          { kind: 'phone' as const, id: 'work', label: 'Work' },
        ],
      },
    ],
  };
  it('counts as one item answered by any child', () => {
    expect(evaluateSection(def, {}, opts)).toMatchObject({ required: 1, answered: 0, status: 'not-started' });
    expect(evaluateSection(def, { x: { work: { number: '555-1212' } } }, opts)).toMatchObject({ required: 1, answered: 1, status: 'done' });
  });
});
