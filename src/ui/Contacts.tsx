import { useState } from 'preact/hooks';
import type { Hint } from '../engine/checks';
import type { Person } from '../engine/people';
import { jumpHref } from '../engine/walk';
import { updateSettings } from '../store/store';

/** Every person named anywhere in the answers, merged by name, with links to each place they appear. */
export function ContactsPage({ people, hints, contacted = [] }: { people: Person[]; hints: Hint[]; contacted?: string[] }) {
  const told = new Set(contacted);
  const setTold = (key: string, on: boolean) => {
    const next = new Set(told);
    if (on) next.add(key);
    else next.delete(key);
    updateSettings({ contacted: [...next] });
  };
  // Only full names have a stable key to remember the tick by.
  const named = (p: Person) => !p.key.startsWith('unnamed-');
  const toldCount = people.filter((p) => named(p) && told.has(p.key)).length;
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q
    ? people.filter((p) => p.display.toLowerCase().includes(q) || p.places.some((pl) => pl.role.toLowerCase().includes(q)))
    : people;
  const hintsFor = (p: Person) => hints.filter((h) => h.id.startsWith('same-person:') && h.id.endsWith(`:${p.key}`));
  const flagged = people.filter((p) => hintsFor(p).length).length;
  return (
    <article class="section-page contacts-page">
      <h1>Contacts</h1>
      <p class="muted">
        Everyone you have named on the form: references, verifiers, supervisors, family, contacts and providers. People with the same first and
        last name are shown together. Use it to give people a heads-up that an investigator may call, and to check nobody is listed where the form
        says not to.
      </p>
      {people.length === 0 ? (
        <p class="empty">No people entered yet. Names you enter in any section will appear here.</p>
      ) : (
        <>
          <div class="contacts-tools no-print">
            <input
              class="input"
              type="search"
              placeholder="Search names or roles"
              aria-label="Search contacts"
              value={query}
              onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            />
            <span class="muted">
              {people.length} {people.length === 1 ? 'person' : 'people'}
              {flagged > 0 && ` · ${flagged} to check`}
              {` · ${toldCount} given a heads-up`}
            </span>
          </div>
          <ul class="people">
            {shown.map((p) => {
              const ph = hintsFor(p);
              const contact = [...new Map(p.places.flatMap((pl) => pl.contact).map((c) => [`${c.label}:${c.text}`, c])).values()];
              return (
                <li class={`person ${ph.length ? 'has-hint' : ''} ${named(p) && told.has(p.key) ? 'is-told' : ''}`}>
                  <div class="person-head">
                    <h2>{p.display || 'Name not complete'}</h2>
                    {p.places.length > 1 && <span class="person-count">Listed {p.places.length} times</span>}
                    {named(p) ? (
                      <label class="check person-told">
                        <input type="checkbox" checked={told.has(p.key)} onChange={(e) => setTold(p.key, (e.target as HTMLInputElement).checked)} />
                        <span>Gave a heads-up</span>
                      </label>
                    ) : (
                      <span class="person-count">Add a first and last name to track a heads-up</span>
                    )}
                  </div>
                  {ph.map((h) => (
                    <p class="person-hint">⚠ {h.message}</p>
                  ))}
                  <ul class="person-places">
                    {p.places.map((pl) => (
                      <li>
                        <a class="btn btn-small" href={jumpHref(pl.sectionId, pl.path)}>
                          Section {pl.sectionId}
                        </a>
                        <span>
                          <strong>{pl.role}</strong>
                          {pl.where && <span class="muted"> · {pl.where}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {contact.length > 0 && (
                    <dl class="person-contact">
                      {contact.map((c) => (
                        <div>
                          <dt>{c.label}</dt>
                          <dd>{c.text}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </article>
  );
}
