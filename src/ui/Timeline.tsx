import type { CoverageResult } from '../engine/coverage';
import { describeSpan, formatMonth } from '../engine/dates';

interface Props {
  result: CoverageResult;
  /** Label for each segment, by entry index. */
  labelFor: (index: number) => string;
  onGap: (start: number, end: number) => void;
  onSegment: (entryId: string) => void;
}

const W = 1000;
const ROW = 22;
const PAD_TOP = 8;

/**
 * Horizontal coverage chart: the lookback window left (oldest) to right (now),
 * one lane per overlapping entry, gaps shaded and clickable. Gaps are also
 * listed as text below, so the chart is never the only way to see them.
 */
export function Timeline({ result, labelFor, onGap, onSegment }: Props) {
  const { windowStart: a, windowEnd: b } = result;
  const span = b - a + 1;
  const x = (m: number) => ((Math.max(a, Math.min(m, b + 1)) - a) / span) * W;

  // Greedy lane assignment so overlapping entries stack.
  const lanes: number[] = [];
  const placed = result.segments
    .filter((s) => s.end >= a && s.start <= b)
    .map((s) => {
      let lane = lanes.findIndex((end) => end < s.start);
      if (lane === -1) {
        lane = lanes.length;
        lanes.push(s.end);
      } else lanes[lane] = s.end;
      return { ...s, lane };
    });
  const laneCount = Math.max(1, lanes.length);
  const height = PAD_TOP + laneCount * (ROW + 4) + 26;

  const years: number[] = [];
  for (let m = a; m <= b; m++) if (m % 12 === 0) years.push(m);

  const info = !!result.rule.informational;
  const covered = span - [...result.gaps, ...result.shortGaps].reduce((n, g) => n + (g.end - g.start + 1), 0);

  return (
    <figure class="timeline">
      <figcaption>
        <span><strong>{result.rule.label}</strong>, {formatMonth(a)} to {formatMonth(b)}</span>
        <span class={`tl-badge ${info ? '' : result.gaps.length ? 'bad' : result.shortGaps.length ? 'warn' : result.segments.length ? 'good' : ''}`}>
          {result.segments.length === 0
            ? 'No dates yet'
            : info
              ? 'For reference: gaps are allowed'
              : result.gaps.length
                ? `${result.gaps.length} gap${result.gaps.length === 1 ? '' : 's'}`
                : result.shortGaps.length
                  ? 'Covered, with short gaps to check'
                  : 'Fully covered'}
        </span>
        <span class="tl-pct">{Math.round((covered / span) * 100)}% of months covered</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={`${result.rule.label} timeline`} preserveAspectRatio="none">
        {years.map((m) => (
          <g>
            <line x1={x(m)} x2={x(m)} y1={0} y2={height - 18} class="tl-tick" />
            <text x={x(m) + 3} y={height - 4} class="tl-year">
              {Math.floor(m / 12)}
            </text>
          </g>
        ))}
        {!info && result.gaps.map((g) => (
          <rect
            x={x(g.start)}
            y={PAD_TOP - 4}
            width={Math.max(3, x(g.end + 1) - x(g.start))}
            height={laneCount * (ROW + 4) + 4}
            class="tl-gap"
            tabIndex={0}
            role="button"
            aria-label={`Gap ${formatMonth(g.start)} to ${formatMonth(g.end)}. Add an entry for it.`}
            onClick={() => onGap(g.start, g.end)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onGap(g.start, g.end)}
          >
            <title>
              Gap: {formatMonth(g.start)} to {formatMonth(g.end)}. Click to add an entry.
            </title>
          </rect>
        ))}
        {!info &&
          result.shortGaps.map((g) => (
            <rect
              x={x(g.start)}
              y={PAD_TOP - 4}
              width={Math.max(3, x(g.end + 1) - x(g.start))}
              height={laneCount * (ROW + 4) + 4}
              class="tl-shortgap"
            >
              <title>
                Short gap {formatMonth(g.start)} to {formatMonth(g.end)}. {result.rule.shortGapNote ?? ''}
              </title>
            </rect>
          ))}
        {placed.map((s) => (
          <g
            class={`tl-seg ${s.nested ? 'is-nested' : ''}`}
            tabIndex={0}
            role="button"
            aria-label={`${labelFor(s.index)}: ${formatMonth(s.start)} to ${s.present ? 'present' : formatMonth(s.end)}`}
            onClick={() => onSegment(s.entryId)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSegment(s.entryId)}
          >
            <rect x={x(s.start)} y={PAD_TOP + s.lane * (ROW + 4)} width={Math.max(3, x(s.end + 1) - x(s.start))} height={ROW} rx={4} />
            <title>
              #{s.index + 1} {labelFor(s.index)}: {formatMonth(s.start)} to {s.present ? 'present' : formatMonth(s.end)}
            </title>
          </g>
        ))}
      </svg>
      {!info && result.gaps.length > 0 && (
        <ul class="tl-gaps">
          {result.gaps.map((g) => (
            <li>
              Gap {formatMonth(g.start)} to {formatMonth(g.end)} ({describeSpan(g.start, g.end)})
              <button type="button" class="btn btn-small" onClick={() => onGap(g.start, g.end)}>
                Add entry for this gap
              </button>
            </li>
          ))}
        </ul>
      )}
      {!info && result.shortGaps.length > 0 && (
        <ul class="tl-gaps tl-short">
          {result.shortGaps.map((g) => (
            <li>
              Short gap {formatMonth(g.start)} to {formatMonth(g.end)} ({describeSpan(g.start, g.end)}). {result.rule.shortGapNote}
              <button type="button" class="btn btn-small" onClick={() => onGap(g.start, g.end)}>
                Add entry for this gap
              </button>
            </li>
          ))}
        </ul>
      )}
      {result.invalid.length > 0 && result.segments.length + result.invalid.length > 0 && (
        <p class="tl-note">
          Not on the chart yet (missing or reversed dates): {result.invalid.map((i) => `#${i + 1}`).join(', ')}
        </p>
      )}
    </figure>
  );
}
