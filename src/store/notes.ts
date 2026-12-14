/**
 * Notes and "mark for later" flags on any question, list, entry or section.
 *
 * Stored inside answers, next to what they are about, so they travel with
 * downloads and survive older versions of the app (which keep unknown keys):
 *   "<fieldId>:note"  on the scope holding the field (a section or an entry)
 *   "_note"           on a section scope or a list entry, about the whole of it
 * Value: NoteValue. Notes never count toward progress.
 */
import type { Scope, SectionDef } from '../schema/types';
import { placeLabel, walkAnswers } from '../engine/walk';
import { setValue, type Path } from './store';

export interface NoteValue {
  /** "Mark for later". */
  flagged?: boolean;
  text?: string;
  /** ISO time of the last change. */
  updatedAt?: string;
}

export const NOTE_SUFFIX = ':note';
export const SCOPE_NOTE = '_note';

export const noteKey = (fieldId: string) => fieldId + NOTE_SUFFIX;

/** Reads a stored note defensively: anything malformed counts as no note. */
export function readNote(v: unknown): NoteValue | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const n = v as NoteValue;
  const text = typeof n.text === 'string' && n.text.trim() !== '' ? n.text : undefined;
  const flagged = n.flagged === true;
  if (!text && !flagged) return undefined;
  return { text, flagged, updatedAt: typeof n.updatedAt === 'string' ? n.updatedAt : undefined };
}

/** Changes a note; removes it when it ends up with neither text nor flag. */
export function writeNote(scopePath: Path, key: string, current: unknown, patch: Partial<NoteValue>) {
  const base = current && typeof current === 'object' && !Array.isArray(current) ? (current as NoteValue) : {};
  const next: NoteValue = { ...base, ...patch, updatedAt: new Date().toISOString() };
  if (!next.flagged) delete next.flagged;
  if (next.text === undefined || next.text === '') delete next.text;
  setValue([...scopePath, key], next.flagged || next.text ? next : undefined);
}

export interface NoteItem {
  sectionId: string;
  sectionTitle: string;
  /** What the note is about: a question label, "Residence #2", or the section. */
  label: string;
  /** Entry breadcrumb, e.g. "Residence #2". */
  where: string;
  /** Index path inside the section for jumping there ("" for the section itself). */
  path: string;
  /** Store path of the scope holding the note, and its key there. */
  scopePath: Path;
  key: string;
  note: NoteValue;
  raw: unknown;
}

/** Every note in the answers, in form order. Includes notes on questions currently hidden. */
export function collectNotes(sections: SectionDef[], all: Record<string, Scope>, asOf: Date): NoteItem[] {
  const out: NoteItem[] = [];
  for (const s of sections) {
    if (s.draft) continue;
    const raw = all[s.id]?.[SCOPE_NOTE];
    const note = readNote(raw);
    if (note) out.push({ sectionId: s.id, sectionTitle: s.title, label: 'Whole section', where: '', path: '', scopePath: [s.id], key: SCOPE_NOTE, note, raw });
    walkAnswers(
      [s],
      all,
      asOf,
      (v) => {
        const key = noteKey(v.field.id);
        const fieldNote = readNote(v.scope[key]);
        if (fieldNote) {
          out.push({
            sectionId: s.id,
            sectionTitle: s.title,
            label: v.field.label,
            where: placeLabel(v),
            path: v.path,
            scopePath: v.storePath.slice(0, -1),
            key,
            note: fieldNote,
            raw: v.scope[key],
          });
        }
        if (v.field.kind === 'list' && Array.isArray(v.scope[v.field.id])) {
          const list = v.field;
          (v.scope[list.id] as Scope[]).forEach((entry, index) => {
            const n = readNote(entry?.[SCOPE_NOTE]);
            if (!n) return;
            const label = placeLabel({ entries: [...v.entries, { list, entry, index }] });
            out.push({
              sectionId: s.id,
              sectionTitle: s.title,
              label: list.summary?.(entry, index) ? `${label}: ${list.summary(entry, index)}` : label,
              where: placeLabel(v),
              path: `${v.path}.${index}`,
              scopePath: [...v.storePath, String(entry._id)],
              key: SCOPE_NOTE,
              note: n,
              raw: entry[SCOPE_NOTE],
            });
          });
        }
      },
      { visibleOnly: false },
    );
  }
  return out;
}
