import type { CoverageRule, DateRangeValue, Scope } from '../schema/types';
import { monthOf, toMonth, type MonthIndex } from './dates';

export interface Segment {
  /** Index of the entry in its list. */
  index: number;
  entryId: string;
  start: MonthIndex;
  /** Inclusive. */
  end: MonthIndex;
  present: boolean;
  /** Came from a nested range (e.g. an additional period with the same employer). */
  nested?: boolean;
}

export interface Span {
  start: MonthIndex;
  /** Inclusive. */
  end: MonthIndex;
}

export interface CoverageResult {
  rule: CoverageRule;
  /** First month that must be covered. */
  windowStart: MonthIndex;
  /** Last month that must be covered (the reference month). */
  windowEnd: MonthIndex;
  segments: Segment[];
  gaps: Span[];
  /** Gaps short enough to be allowed (see CoverageRule.shortGapMonths). Not counted in `gaps`. */
  shortGaps: Span[];
  /** Months covered by more than one entry (informational: the form allows this). */
  overlaps: Span[];
  /** Entries whose dates are missing or reversed, by index. */
  invalid: number[];
  complete: boolean;
}

export interface CoverageInput {
  rule: CoverageRule;
  entries: Scope[];
  /** Reference date for the lookback ("today" or the planned submission date). */
  asOf: Date;
  /** Date of birth "YYYY-MM-DD", used for the 18th-birthday rule. */
  dob?: string;
}

/** Compute the window the form requires to be covered. */
export function lookbackWindow(
  rule: CoverageRule,
  asOf: Date,
  dob?: string,
): { start: MonthIndex; end: MonthIndex } {
  const end = monthOf(asOf);
  let start = end - rule.years * 12 + 1;
  const birth = toMonth(dob);
  if (rule.from18 && birth !== undefined) {
    const turned18 = birth + 18 * 12;
    // Do not list before 18 unless needed to show minYears of history.
    const minStart = end - rule.from18.minYears * 12 + 1;
    start = Math.max(start, Math.min(turned18, minStart));
  }
  return { start, end };
}

export function computeCoverage({ rule, entries, asOf, dob }: CoverageInput): CoverageResult {
  const { start: windowStart, end: windowEnd } = lookbackWindow(rule, asOf, dob);
  const tolerance = rule.toleranceMonths ?? 0;
  const segments: Segment[] = [];
  const invalid: number[] = [];

  const toSegment = (r: DateRangeValue, index: number, entryId: string): Segment | undefined => {
    const start = toMonth(r.from);
    const end = r.present ? windowEnd : toMonth(r.to);
    if (start === undefined || end === undefined || end < start) return undefined;
    return { index, entryId, start, end, present: !!r.present };
  };

  entries.forEach((entry, index) => {
    const entryId = String(entry._id ?? index);
    const seg = toSegment((entry[rule.range] ?? {}) as DateRangeValue, index, entryId);
    if (seg) segments.push(seg);
    else invalid.push(index);
    for (const n of rule.nested ?? []) {
      const kids = (entry[n.list] as Scope[] | undefined) ?? [];
      for (const kid of kids) {
        const s2 = toSegment((kid[n.range] ?? {}) as DateRangeValue, index, entryId);
        if (s2) segments.push({ ...s2, nested: true });
      }
    }
  });

  // Walk month by month over the window; windows are at most a few hundred months.
  const counts = new Map<MonthIndex, number>();
  for (const s of segments) {
    const a = Math.max(s.start, windowStart);
    const b = Math.min(s.end, windowEnd);
    for (let m = a; m <= b; m++) counts.set(m, (counts.get(m) ?? 0) + 1);
  }

  const gaps: Span[] = [];
  const overlaps: Span[] = [];
  let gapStart: MonthIndex | undefined;
  let overStart: MonthIndex | undefined;
  for (let m = windowStart; m <= windowEnd + 1; m++) {
    const c = m <= windowEnd ? counts.get(m) ?? 0 : -1;
    if (c === 0 && gapStart === undefined) gapStart = m;
    if (c !== 0 && gapStart !== undefined) {
      gaps.push({ start: gapStart, end: m - 1 });
      gapStart = undefined;
    }
    if (c > 1 && overStart === undefined) overStart = m;
    if (c <= 1 && overStart !== undefined) {
      overlaps.push({ start: overStart, end: m - 1 });
      overStart = undefined;
    }
  }

  const len = (g: Span) => g.end - g.start + 1;
  const short = rule.shortGapMonths ?? 0;
  const kept = gaps.filter((g) => len(g) > tolerance);
  const shortGaps = kept.filter((g) => len(g) <= short && g.start !== windowStart && g.end !== windowEnd);
  const realGaps = kept.filter((g) => !shortGaps.includes(g));
  return {
    rule,
    windowStart,
    windowEnd,
    segments: segments.sort((a, b) => a.start - b.start || a.end - b.end),
    gaps: realGaps,
    shortGaps,
    overlaps,
    invalid,
    complete: rule.informational ? segments.length > 0 : realGaps.length === 0 && segments.length > 0,
  };
}
