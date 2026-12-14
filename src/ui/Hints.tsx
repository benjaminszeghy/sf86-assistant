import type { Hint } from '../engine/checks';

/** "Worth a second look" box: cross-section consistency hints with links to each place. */
export function HintList({ hints, title = 'Worth a second look' }: { hints: Hint[]; title?: string }) {
  if (!hints.length) return null;
  return (
    <section class="hints no-print" aria-label={title}>
      <h2>
        {title} <span class="count">{hints.length}</span>
      </h2>
      <p class="muted">These are not errors, and they do not affect your progress. They are things an investigator may ask about, so check each one.</p>
      <ul>
        {hints.map((h) => (
          <li>
            <p>{h.message}</p>
            <p class="hint-links">
              {h.links.map((l, i) => (
                <>
                  {i > 0 && ' · '}
                  <a href={l.href}>{l.label}</a>
                </>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
