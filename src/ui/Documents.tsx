import type { DocItem } from '../engine/documents';
import { jumpHref } from '../engine/walk';
import { sectionById } from '../sections';
import { updateSettings } from '../store/store';

/** Checklist of documents and details to have at hand, built from the answers. */
export function DocumentsPage({ items, gathered }: { items: DocItem[]; gathered: string[] }) {
  const have = new Set(gathered);
  const done = items.filter((i) => have.has(i.id)).length;
  const toggle = (id: string, on: boolean) => {
    const next = new Set(have);
    if (on) next.add(id);
    else next.delete(id);
    updateSettings({ gathered: [...next] });
  };
  return (
    <article class="section-page documents-page">
      <h1>Documents to gather</h1>
      <p class="muted">
        What to have at hand before you type into e-App, based on your answers so far. The list grows as you answer more sections. Tick items off
        as you find them ({done} of {items.length} done).
      </p>
      <ul class="doc-list">
        {items.map((i) => (
          <li class={have.has(i.id) ? 'is-done' : ''}>
            <label class="check">
              <input type="checkbox" checked={have.has(i.id)} onChange={(e) => toggle(i.id, (e.target as HTMLInputElement).checked)} />
              <span>{i.text}</span>
            </label>
            <a class="doc-link" href={jumpHref(i.sectionId, i.path)}>
              Section {i.sectionId}. {sectionById(i.sectionId)?.title}
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}
