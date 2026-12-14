/**
 * Saved-data compatibility: schema version, migrations, and the guard that
 * makes any saved answers safe to render with the current schema.
 *
 * Read docs/DATA-COMPATIBILITY.md before changing a field id, kind or option
 * value. The short version: adding fields and options is always safe; renaming,
 * removing or changing the kind of anything needs a migration below and a
 * SCHEMA_VERSION bump, and tests/compat.test.ts will fail until you add one.
 */
import type { ChoiceOption, Field, ListField, Scope, SectionDef } from '../schema/types';

/**
 * Version of the shape of `answers`. Bump it (by one) whenever a migration is
 * added. Files and localStorage carry the version they were written with.
 */
export const SCHEMA_VERSION = 1;

export type Answers = Record<string, Scope>;

export interface Migration {
  /** Upgrades data written at this version to `from + 1`. */
  from: number;
  /** One line for the changelog, e.g. "Section 11: rename addr to address". */
  describe: string;
  /**
   * Receives a private deep copy; may mutate and return it. Must be idempotent
   * (running it on already-migrated data changes nothing), because a stale
   * open tab can write old-version data on top of migrated data.
   */
  up: (answers: Answers) => Answers;
}

/**
 * Ordered list of migrations. Entry i upgrades version i+1 to i+2, so its
 * `from` must equal i+1 and the last one must end at SCHEMA_VERSION.
 *
 * Example, for a v1 -> v2 release that renames a field inside list entries:
 *   { from: 1, describe: 'Section 11: rename addr to address',
 *     up: (a) => renameField(a, '11', ['residences', 'addr'], 'address') },
 */
export const MIGRATIONS: Migration[] = [];

/** Upgrade answers saved at `from` to SCHEMA_VERSION. Unknown or missing versions are treated as current. */
export function migrate(answers: Answers, from: number): Answers {
  let out = structuredClone(answers);
  const start = Number.isInteger(from) && from >= 1 ? from : SCHEMA_VERSION;
  for (const m of MIGRATIONS) if (m.from >= start) out = m.up(out);
  return out;
}

/* ---------- helpers for writing migrations ---------- */

/**
 * Call fn on every scope that holds `path`'s last segment. `path` lists list
 * field ids leading to the field (groups are flat and never appear in paths),
 * then the field id: ['residences', 'address'] means answers[s].residences[*].address.
 */
export function forEachScope(answers: Answers, sectionId: string, path: string[], fn: (scope: Scope) => void) {
  const visit = (scope: unknown, rest: string[]) => {
    if (!isObj(scope)) return;
    if (rest.length === 1) return fn(scope);
    const entries = scope[rest[0]];
    if (Array.isArray(entries)) for (const e of entries) visit(e, rest.slice(1));
  };
  visit(answers[sectionId], path);
}

/** Rename a field, carrying its ":na", ":est", ":note" and ":legacy" companions. Idempotent. */
export function renameField(answers: Answers, sectionId: string, path: string[], newId: string): Answers {
  const oldId = path[path.length - 1];
  forEachScope(answers, sectionId, path, (scope) => {
    for (const suffix of ['', ':na', ':est', ':note', ':legacy']) {
      if (scope[oldId + suffix] === undefined) continue;
      if (scope[newId + suffix] === undefined) scope[newId + suffix] = scope[oldId + suffix];
      delete scope[oldId + suffix];
    }
  });
  return answers;
}

/** Replace a field's stored value. Return undefined from fn to delete it. */
export function mapField(answers: Answers, sectionId: string, path: string[], fn: (v: unknown) => unknown): Answers {
  const id = path[path.length - 1];
  forEachScope(answers, sectionId, path, (scope) => {
    if (scope[id] === undefined) return;
    const next = fn(scope[id]);
    if (next === undefined) delete scope[id];
    else scope[id] = next;
  });
  return answers;
}

/** Rename a radio/select/yesno/checkboxes option value. */
export function renameOption(answers: Answers, sectionId: string, path: string[], from: string, to: string): Answers {
  return mapField(answers, sectionId, path, (v) =>
    Array.isArray(v) ? [...new Set(v.map((x) => (x === from ? to : x)))] : v === from ? to : v,
  );
}

/** Move a whole section's answers to a new section id (e.g. a form revision renumbers sections). */
export function renameSection(answers: Answers, from: string, to: string): Answers {
  if (answers[from] !== undefined && answers[to] === undefined) answers[to] = answers[from];
  delete answers[from];
  return answers;
}

/* ---------- conforming saved data to the current schema ---------- */

const isObj = (v: unknown): v is Scope => !!v && typeof v === 'object' && !Array.isArray(v);

/** Fields stored in one scope: groups are flattened (they share their parent's scope). */
export function scopeFields(fields: Field[]): Field[] {
  return fields.flatMap((f) => (f.kind === 'group' ? scopeFields(f.fields) : f.kind === 'info' ? [] : [f]));
}

const TEXTLIKE = new Set(['text', 'textarea', 'email', 'number', 'money', 'ssn', 'country', 'state', 'radio', 'select', 'yesno']);
const OBJECT_KINDS = new Set(['date', 'daterange', 'name', 'address', 'phone']);

/** Whether a stored value has the shape the field kind's renderer expects. */
export function shapeOk(field: Field, v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (TEXTLIKE.has(field.kind)) return typeof v === 'string';
  if (OBJECT_KINDS.has(field.kind)) return isObj(v);
  if (field.kind === 'checkboxes') return Array.isArray(v) && v.every((x) => typeof x === 'string');
  if (field.kind === 'list') return Array.isArray(v);
  return true;
}

/** Allowed stored values for choice fields, or undefined when any string is allowed. */
export function optionValues(field: Field): string[] | undefined {
  if (field.kind === 'yesno') return ['yes', 'no', ...(field.allowUnknown ? ['unknown'] : [])];
  if (field.kind === 'radio' || field.kind === 'select' || field.kind === 'checkboxes') {
    return (field.options ?? []).map((o: ChoiceOption) => o.value);
  }
  return undefined;
}

function genId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/**
 * Make saved answers safe for the current schema without losing anything:
 * - numbers in text-like fields become strings;
 * - any other value whose shape no longer matches its field's kind is moved
 *   aside to "<fieldId>:legacy" (kept in storage and downloads, never rendered),
 *   so a future migration can still recover it;
 * - list entries get a unique `_id` if missing or duplicated.
 * Unknown sections and keys are kept as they are. Returns a new object.
 */
export function conformAnswers(answers: Answers, sections: SectionDef[]): Answers {
  const out: Answers = {};
  for (const [id, scope] of Object.entries(answers)) {
    const def = sections.find((s) => s.id === id);
    if (!def) out[id] = structuredClone(scope);
    else if (isObj(scope)) out[id] = conformScope(scope, def.fields);
    else out[id] = { ':legacy': structuredClone(scope) };
  }
  return out;
}

function conformScope(scope: Scope, fields: Field[]): Scope {
  const copy: Scope = structuredClone(scope);
  for (const f of scopeFields(fields)) {
    let v = copy[f.id];
    if (v === undefined) continue;
    if (TEXTLIKE.has(f.kind) && typeof v === 'number') v = copy[f.id] = String(v);
    if (!shapeOk(f, v)) {
      setAside(copy, f.id, v);
      continue;
    }
    if (f.kind === 'list' && Array.isArray(v)) copy[f.id] = conformEntries(copy, f, v);
  }
  return copy;
}

function conformEntries(parent: Scope, f: ListField, entries: unknown[]): Scope[] {
  const seen = new Set<string>();
  const kept: Scope[] = [];
  for (const e of entries) {
    if (!isObj(e)) {
      setAside(parent, f.id, e);
      continue;
    }
    const entry = conformScope(e, f.fields);
    let id = typeof entry._id === 'string' && entry._id ? entry._id : genId();
    while (seen.has(id)) id = genId();
    seen.add(id);
    entry._id = id;
    kept.push(entry);
  }
  return kept;
}

function setAside(scope: Scope, id: string, value: unknown) {
  const key = `${id}:legacy`;
  const prev = scope[key];
  scope[key] = prev === undefined ? value : [...(Array.isArray(prev) ? prev : [prev]), value];
  delete scope[id];
}

/**
 * Problems that would lose or misread data: keys the current schema does not
 * know, values of the wrong shape, and choice values that are not options.
 * Used by tests against frozen fixtures from every past schema version.
 */
export function schemaProblems(answers: Answers, sections: SectionDef[]): string[] {
  const problems: string[] = [];
  for (const [sid, scope] of Object.entries(answers)) {
    const def = sections.find((s) => s.id === sid);
    if (!def) problems.push(`section ${sid}: not in the current schema`);
    else checkScope(scope, def.fields, sid, problems);
  }
  return problems;
}

function checkScope(scope: Scope, fields: Field[], path: string, problems: string[]) {
  const byId = new Map(scopeFields(fields).map((f) => [f.id, f]));
  for (const [key, v] of Object.entries(scope)) {
    // App metadata, not answers: entry ids and notes (src/store/notes.ts).
    if (key === '_id' || key === '_note') continue;
    const [id, suffix] = key.split(':');
    const f = byId.get(id);
    const here = `${path}.${key}`;
    if (!f) {
      problems.push(`${here}: no such field`);
      continue;
    }
    if (suffix !== undefined) {
      if (suffix === 'na' && 'naLabel' in f && f.naLabel) continue;
      if (suffix === 'est' && 'allowEst' in f && f.allowEst) continue;
      if (suffix === 'note') continue;
      problems.push(`${here}: unexpected companion key`);
      continue;
    }
    if (!shapeOk(f, v)) {
      problems.push(`${here}: value does not fit a ${f.kind} field`);
      continue;
    }
    const allowed = optionValues(f);
    if (allowed) {
      for (const x of Array.isArray(v) ? v : [v]) {
        if (typeof x === 'string' && !allowed.includes(x)) problems.push(`${here}: "${x}" is not an option`);
      }
    }
    if (f.kind === 'list' && Array.isArray(v)) {
      v.forEach((e, i) => (isObj(e) ? checkScope(e, f.fields, `${here}[${i}]`, problems) : problems.push(`${here}[${i}]: not an entry`)));
    }
  }
}
