import { useState } from 'preact/hooks';
import type { Scope } from '../schema/types';
import { readNote, writeNote, type NoteItem, type NoteValue } from '../store/notes';
import type { Path } from '../store/store';
import { jumpHref } from '../engine/walk';

/** Small button beside a question that opens its note. Filled when a note or flag exists. */
export function NoteButton({ note, label, onClick }: { note?: NoteValue; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      class={`note-btn ${note ? 'has-note' : ''} ${note?.flagged ? 'is-flagged' : ''}`}
      aria-label={note ? `Note on ${label}` : `Add a note or mark for later: ${label}`}
      title={note ? 'Your note' : 'Add a note or mark for later'}
      onClick={onClick}
    >
      {note?.flagged ? '⚑' : '✎'}
    </button>
  );
}

/** The note itself: shown while editing, or as a short summary once it has content. */
export function NoteBox({
  scopePath,
  noteKey,
  raw,
  editing,
  setEditing,
}: {
  scopePath: Path;
  noteKey: string;
  raw: unknown;
  editing: boolean;
  setEditing: (on: boolean) => void;
}) {
  const note = readNote(raw);
  if (!editing && !note) return null;
  const id = ['note', ...scopePath, noteKey].join('-').replace(/[^\w-]/g, '_');
  if (!editing && note) {
    return (
      <div class={`note-box ${note.flagged ? 'is-flagged' : ''}`}>
        {note.flagged && <span class="note-flag">⚑ Marked for later</span>}
        {note.text && <span class="note-text">{note.text}</span>}
        <button type="button" class="btn btn-small btn-quiet" onClick={() => setEditing(true)}>
          Edit
        </button>
      </div>
    );
  }
  const raw2 = raw as NoteValue | undefined;
  return (
    <div class="note-box is-editing">
      <label class="check">
        <input type="checkbox" checked={!!raw2?.flagged} onChange={(e) => writeNote(scopePath, noteKey, raw, { flagged: (e.target as HTMLInputElement).checked })} />
        <span>⚑ Mark for later</span>
      </label>
      <label class="sub" for={id}>
        <span class="sub-label">Note (only you see this; it is not part of your answers)</span>
      </label>
      <textarea
        id={id}
        class="input textarea"
        rows={2}
        value={raw2?.text ?? ''}
        autoFocus={!note}
        onInput={(e) => writeNote(scopePath, noteKey, raw, { text: (e.target as HTMLTextAreaElement).value })}
      />
      <div class="note-actions">
        <button type="button" class="btn btn-small" onClick={() => setEditing(false)}>
          Done
        </button>
        {note && (
          <button
            type="button"
            class="btn btn-small btn-quiet btn-danger"
            onClick={() => {
              writeNote(scopePath, noteKey, raw, { flagged: false, text: '' });
              setEditing(false);
            }}
          >
            Delete note
          </button>
        )}
      </div>
    </div>
  );
}

/** Button + box state for one note location. */
export function useNote(scope: Scope, key: string) {
  const [editing, setEditing] = useState(false);
  return { raw: scope[key], note: readNote(scope[key]), editing, setEditing, toggle: () => setEditing(!editing) };
}

/** The Notes page: every note and flag, grouped by section, with links back. */
export function NotesPage({ items }: { items: NoteItem[] }) {
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const shown = onlyFlagged ? items.filter((i) => i.note.flagged) : items;
  const flagged = items.filter((i) => i.note.flagged).length;
  const bySection: NoteItem[][] = [];
  for (const i of shown) {
    const last = bySection[bySection.length - 1];
    if (last && last[0].sectionId === i.sectionId) last.push(i);
    else bySection.push([i]);
  }
  return (
    <article class="section-page notes-page">
      <h1>Notes and flags</h1>
      <p class="muted">
        Use the ✎ button next to any question, list, entry or section title to mark it for later or write yourself a note. Notes are saved with
        your answers and in downloaded files, but they are never part of the form.
      </p>
      {items.length === 0 ? (
        <p class="empty">No notes yet.</p>
      ) : (
        <>
          <div class="filter-row no-print" role="group" aria-label="Filter">
            <button type="button" class={`btn btn-small ${!onlyFlagged ? 'is-on' : ''}`} aria-pressed={!onlyFlagged} onClick={() => setOnlyFlagged(false)}>
              All ({items.length})
            </button>
            <button type="button" class={`btn btn-small ${onlyFlagged ? 'is-on' : ''}`} aria-pressed={onlyFlagged} onClick={() => setOnlyFlagged(true)}>
              ⚑ Marked for later ({flagged})
            </button>
          </div>
          {bySection.map((group) => (
            <section class="notes-section">
              <h2>
                <a href={jumpHref(group[0].sectionId)}>
                  Section {group[0].sectionId}. {group[0].sectionTitle}
                </a>
              </h2>
              <ul class="notes-list">
                {group.map((i) => (
                  <li class={`note-item ${i.note.flagged ? 'is-flagged' : ''}`}>
                    <div class="note-item-head">
                      <a href={jumpHref(i.sectionId, i.path || undefined)}>
                        {i.where && i.key !== '_note' ? <span class="issue-where">{i.where} › </span> : null}
                        {i.label}
                      </a>
                      {i.note.flagged && <span class="note-flag">⚑ Marked for later</span>}
                    </div>
                    {i.note.text && <p class="note-text">{i.note.text}</p>}
                    <div class="note-actions no-print">
                      <button type="button" class="btn btn-small btn-quiet" onClick={() => writeNote(i.scopePath, i.key, i.raw, { flagged: !i.note.flagged })}>
                        {i.note.flagged ? 'Unmark' : 'Mark for later'}
                      </button>
                      <button
                        type="button"
                        class="btn btn-small btn-quiet btn-danger"
                        onClick={() => window.confirm('Delete this note?') && writeNote(i.scopePath, i.key, i.raw, { flagged: false, text: '' })}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </article>
  );
}
