import { describe, expect, it } from 'vitest';
import { computeCoverage, lookbackWindow } from '../src/engine/coverage';
import { toMonth } from '../src/engine/dates';
import type { CoverageRule } from '../src/schema/types';

const rule: CoverageRule = { list: 'residences', range: 'dates', years: 10, from18: { minYears: 2 }, label: 'Residence history' };
const asOf = new Date(2026, 11, 11); // Dec 2026

describe('lookbackWindow', () => {
  it('covers 120 months ending in the reference month', () => {
    const w = lookbackWindow(rule, asOf);
    expect(w.end).toBe(toMonth('2026-12'));
    expect(w.start).toBe(toMonth('2017-01'));
    expect(w.end - w.start + 1).toBe(120);
  });
  it('starts at the 18th birthday when that is later', () => {
    const w = lookbackWindow(rule, asOf, '2003-05-20');
    expect(w.start).toBe(toMonth('2021-05'));
  });
  it('still requires at least 2 years of history for young applicants', () => {
    const w = lookbackWindow(rule, asOf, '2007-03-01'); // turns 18 in 03/2025
    expect(w.start).toBe(toMonth('2025-01'));
  });
});

describe('computeCoverage', () => {
  it('reports no gaps when entries touch month to month', () => {
    const r = computeCoverage({
      rule,
      asOf,
      entries: [
        { _id: 'a', dates: { from: '2021-06', present: true } },
        { _id: 'b', dates: { from: '2016-01', to: '2021-05' } },
      ],
    });
    expect(r.gaps).toEqual([]);
    expect(r.complete).toBe(true);
  });

  it('accepts entries that share a boundary month', () => {
    const r = computeCoverage({
      rule,
      asOf,
      entries: [
        { _id: 'a', dates: { from: '2021-06', present: true } },
        { _id: 'b', dates: { from: '2016-01', to: '2021-06' } },
      ],
    });
    expect(r.gaps).toEqual([]);
    expect(r.overlaps).toEqual([{ start: toMonth('2021-06'), end: toMonth('2021-06') }]);
  });

  it('finds a gap between entries and at the start of the window', () => {
    const r = computeCoverage({
      rule,
      asOf,
      entries: [
        { _id: 'a', dates: { from: '2022-01', present: true } },
        { _id: 'b', dates: { from: '2018-03', to: '2021-08' } },
      ],
    });
    expect(r.gaps).toEqual([
      { start: toMonth('2017-01'), end: toMonth('2018-02') },
      { start: toMonth('2021-09'), end: toMonth('2021-12') },
    ]);
    expect(r.complete).toBe(false);
  });

  it('flags entries with missing or reversed dates', () => {
    const r = computeCoverage({
      rule,
      asOf,
      entries: [
        { _id: 'a', dates: { from: '2022-01' } },
        { _id: 'b', dates: { from: '2020-01', to: '2019-01' } },
        { _id: 'c', dates: { from: '2017-01', present: true } },
      ],
    });
    expect(r.invalid).toEqual([0, 1]);
    expect(r.gaps).toEqual([]);
  });

  it('treats an empty list as one big gap', () => {
    const r = computeCoverage({ rule, asOf, entries: [] });
    expect(r.gaps).toHaveLength(1);
    expect(r.complete).toBe(false);
  });
});

describe('coverage options', () => {
  it('counts nested ranges as coverage', () => {
    const r = computeCoverage({
      rule: { ...rule, nested: [{ list: 'extra', range: 'd' }] },
      asOf,
      entries: [
        { _id: 'a', dates: { from: '2021-01', present: true }, extra: [{ _id: 'n', d: { from: '2017-01', to: '2020-12' } }] },
      ],
    });
    expect(r.gaps).toEqual([]);
    expect(r.segments.some((s) => s.nested)).toBe(true);
  });
  it('informational rules are complete with any dates', () => {
    const r = computeCoverage({
      rule: { ...rule, informational: true },
      asOf,
      entries: [{ _id: 'a', dates: { from: '2024-01', present: true } }],
    });
    expect(r.gaps.length).toBe(1);
    expect(r.complete).toBe(true);
  });
});

describe('short gaps', () => {
  it('treats gaps up to shortGapMonths inside the window as allowed', () => {
    const r = computeCoverage({
      rule: { ...rule, shortGapMonths: 2 },
      asOf,
      entries: [
        { _id: 'a', dates: { from: '2021-03', present: true } },
        { _id: 'b', dates: { from: '2017-01', to: '2020-12' } },
      ],
    });
    expect(r.gaps).toEqual([]);
    expect(r.shortGaps).toEqual([{ start: toMonth('2021-01'), end: toMonth('2021-02') }]);
    expect(r.complete).toBe(true);
  });
  it('still flags longer gaps', () => {
    const r = computeCoverage({
      rule: { ...rule, shortGapMonths: 2 },
      asOf,
      entries: [
        { _id: 'a', dates: { from: '2021-04', present: true } },
        { _id: 'b', dates: { from: '2017-01', to: '2020-12' } },
      ],
    });
    expect(r.gaps).toHaveLength(1);
  });
});
