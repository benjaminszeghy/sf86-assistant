import type { SectionReport } from '../engine/completion';
import { formatMonth } from '../engine/dates';

const LANES: { section: string; label: string }[] = [
  { section: '11', label: 'Residences (11)' },
  { section: '12', label: 'Schools (12)' },
  { section: '13A', label: 'Employment (13A)' },
];

const W = 1000;
const LABEL_W = 150;
const ROW = 26;

/**
 * Residences, schools and employment on one 10-year axis, so mismatches stand
 * out (a job in Denver while living in Boston, a gap covered by neither).
 */
export function HistoryOverview({ reports, current }: { reports: Record<string, SectionReport>; current?: string }) {
  const lanes = LANES.map((l) => ({ ...l, result: reports[l.section]?.coverage[0] })).filter((l) => l.result);
  if (!lanes.length) return null;
  const a = Math.min(...lanes.map((l) => l.result!.windowStart));
  const b = Math.max(...lanes.map((l) => l.result!.windowEnd));
  const span = b - a + 1;
  const plot = W - LABEL_W;
  const x = (m: number) => LABEL_W + ((Math.max(a, Math.min(m, b + 1)) - a) / span) * plot;
  const height = lanes.length * (ROW + 8) + 24;
  const years: number[] = [];
  for (let m = a; m <= b; m++) if (m % 12 === 0) years.push(m);

  return (
    <figure class="timeline overview">
      <figcaption>
        <span>
          <strong>History overview</strong>, {formatMonth(a)} to {formatMonth(b)}
        </span>
        <span class="tl-pct">Residences and employment must be continuous; schools need not be.</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Residence, school and employment history on one timeline" preserveAspectRatio="none">
        {years.map((m) => (
          <g>
            <line x1={x(m)} x2={x(m)} y1={0} y2={height - 18} class="tl-tick" />
            <text x={x(m) + 3} y={height - 4} class="tl-year">
              {Math.floor(m / 12)}
            </text>
          </g>
        ))}
        {lanes.map((l, i) => {
          const y = i * (ROW + 8) + 4;
          const r = l.result!;
          return (
            <g>
              <a href={`#/section/${l.section}`}>
                <text x={0} y={y + ROW / 2 + 4} class={`ov-label ${current === l.section ? 'is-current' : ''}`}>
                  {l.label}
                </text>
              </a>
              <rect x={LABEL_W} y={y} width={plot} height={ROW} class="ov-lane" />
              {!r.rule.informational &&
                r.segments.length > 0 &&
                r.gaps.map((g) => <rect x={x(g.start)} y={y} width={Math.max(2, x(g.end + 1) - x(g.start))} height={ROW} class="tl-gap" />)}
              {!r.rule.informational &&
                r.shortGaps.map((g) => <rect x={x(g.start)} y={y} width={Math.max(2, x(g.end + 1) - x(g.start))} height={ROW} class="tl-shortgap" />)}
              {r.segments.map((s) => (
                <rect x={x(s.start)} y={y + 3} width={Math.max(2, x(s.end + 1) - x(s.start))} height={ROW - 6} rx={3} class={`ov-seg ov-${l.section}`}>
                  <title>
                    {l.label} #{s.index + 1}: {formatMonth(s.start)} to {s.present ? 'present' : formatMonth(s.end)}
                  </title>
                </rect>
              ))}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
