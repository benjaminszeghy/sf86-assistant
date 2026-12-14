import type { DocItem } from '../engine/documents';
import { jumpHref } from '../engine/walk';
import { sectionById } from '../sections';
import { updateSettings } from '../store/store';

/** Checklist of documents and details to have at hand, built from the answers, grouped by section. */
export function DocumentsPage({ items, gathered }: { items: DocItem[]; gathered: string[] }) {
  const have = new Set(gathered);
  const done = items.filter((i) => have.has(i.id)).length;
  const toggle = (id: string, on: boolean) => {
    const next = new Set(have);
    if (on) next.add(id);
    else next.delete(id);
    updateSettings({ gathered: [...next] });
  };
  // Keep form order, one block per section.
  const order = [...new Set(items.map((i) => i.sectionId))];
  return (
    <article class="section-page documents-page">
      <h1>Documents to gather</h1>
      <p class="muted">
        What to have at hand before you type into e-App, based on your answers so far, including one item for each home, job, trip or debt you
        have entered. The list grows as you answer more. Tick items off as you find them ({done} of {items.length} done).
      </p>
      {order.map((sid) => (
        <section class="doc-section">
          <h2>
            <a href={jumpHref(sid)}>
              Section {sid}. {sectionById(sid)?.title}
            </a>
          </h2>
          <ul class="doc-list">
            {items
              .filter((i) => i.sectionId === sid)
              .map((i) => (
                <li class={`${have.has(i.id) ? 'is-done' : ''} ${i.perEntry ? 'is-entry' : ''}`}>
                  <label class="check">
                    <input type="checkbox" checked={have.has(i.id)} onChange={(e) => toggle(i.id, (e.target as HTMLInputElement).checked)} />
                    <span>{i.text}</span>
                  </label>
                  {i.path && (
                    <a class="doc-link no-print" href={jumpHref(i.sectionId, i.path)}>
                      Go to this {i.perEntry ? 'entry' : 'question'}
                    </a>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
