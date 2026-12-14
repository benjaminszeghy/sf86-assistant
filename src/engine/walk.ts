/**
 * Walks saved answers alongside the schema, so features that look across the
 * whole form (contacts, notes, consistency checks, documents) can find fields
 * without knowing how each section is laid out.
 */
import type { Ctx, Field, ListField, Scope, SectionDef } from '../schema/types';
import { isVisible } from './completion';

export interface EntryStep {
  list: ListField;
  entry: Scope;
  index: number;
}

export interface Visit {
  section: SectionDef;
  field: Field;
  /** The scope holding this field's value: the section, or a list entry. */
  scope: Scope;
  ctx: Ctx;
  /** Path inside the section with list indexes, as completion issues use: "residences.2.address". */
  path: string;
  /** Store path with entry ids, for setValue: ["11", "residences", "<_id>", "address"]. */
  storePath: string[];
  /** The list entries enclosing this field, outermost first. */
  entries: EntryStep[];
}

export interface WalkOptions {
  /** Skip fields hidden by `showIf` (default true). Hidden values are stale answers. */
  visibleOnly?: boolean;
}

/**
 * Calls `visit` for every field (groups are visited, then their fields, which
 * share the group's scope; lists are visited and then their entries walked). Draft sections are skipped.
 */
export function walkAnswers(
  sections: SectionDef[],
  all: Record<string, Scope>,
  asOf: Date,
  visit: (v: Visit) => void,
  opts: WalkOptions = {},
) {
  const visibleOnly = opts.visibleOnly !== false;
  for (const section of sections) {
    if (section.draft) continue;
    const sectionScope = all[section.id] ?? {};
    const walk = (fields: Field[], scope: Scope, path: string, storePath: string[], entries: EntryStep[]) => {
      const ctx: Ctx = { scope, section: sectionScope, all, asOf };
      for (const field of fields) {
        if (field.kind === 'info') continue;
        if (visibleOnly && !isVisible(field, ctx)) continue;
        const here = path ? `${path}.${field.id}` : field.id;
        if (field.kind === 'group') {
          // Visited for its own note; its fields share the enclosing scope and path.
          visit({ section, field, scope, ctx, path: here, storePath: [...storePath, field.id], entries });
          walk(field.fields, scope, path, storePath, entries);
          continue;
        }
        visit({ section, field, scope, ctx, path: here, storePath: [...storePath, field.id], entries });
        if (field.kind === 'list') {
          const list = scope[field.id];
          if (!Array.isArray(list)) continue;
          list.forEach((entry, index) => {
            if (!entry || typeof entry !== 'object') return;
            const e = entry as Scope;
            walk(field.fields, e, `${here}.${index}`, [...storePath, field.id, String(e._id)], [
              ...entries,
              { list: field, entry: e, index },
            ]);
          });
        }
      }
    };
    walk(section.fields, sectionScope, '', [section.id], []);
  }
}

/** "Residence #2 › Verifier name" style breadcrumb for a visit. */
export function placeLabel(v: Pick<Visit, 'entries'>, fieldLabel?: string): string {
  const parts = v.entries.map((e) => `${cap(e.list.itemLabel)} #${e.index + 1}`);
  if (fieldLabel) parts.push(fieldLabel);
  return parts.join(' › ');
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Link that opens a section and scrolls to a field (see SectionPage). */
export function jumpHref(sectionId: string, path?: string): string {
  return path ? `#/section/${sectionId}?at=${encodeURIComponent(path)}` : `#/section/${sectionId}`;
}
