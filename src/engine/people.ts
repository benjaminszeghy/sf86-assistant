/**
 * Everyone named in the answers: references, verifiers, supervisors,
 * relatives, contacts and so on, gathered from every `name` field that is not
 * one of your own names. Used by the Contacts page and the same-person checks.
 *
 * New sections need no code here: a `name` field shows up automatically. Mark
 * your own names `person: 'self'` and other names of a listed person
 * `person: 'alias'` in the schema, and give `role` and `contactFields` for a
 * better description.
 */
import type { AddressValue, Field, NameField, NameValue, PhoneValue, Scope, SectionDef } from '../schema/types';
import { isVisible } from './completion';
import { placeLabel, walkAnswers } from './walk';

export interface ContactBit {
  label: string;
  text: string;
}

export interface PersonPlace {
  sectionId: string;
  sectionTitle: string;
  /** Section id + field id, e.g. "16.name": what the checks match on. */
  slot: string;
  role: string;
  /** "Residence #2" and the entry's summary, to tell entries apart. */
  where: string;
  /** Index path for jumping to the name field. */
  path: string;
  name: NameValue;
  contact: ContactBit[];
}

export interface Person {
  /** Normalized name used to recognize the same person in several places. */
  key: string;
  display: string;
  sortKey: string;
  places: PersonPlace[];
}

const clean = (s?: string) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');

/** "first|last", or undefined when either is missing (such names are never merged). */
export function nameKey(n: NameValue | undefined): string | undefined {
  const first = clean(n?.first);
  const last = clean(n?.last);
  return first && last ? `${first}|${last}` : undefined;
}

export function displayName(n: NameValue): string {
  return [n.first, n.nmn ? '' : n.middle, n.last, n.suffix].filter(Boolean).join(' ');
}

function contactText(field: Field, v: unknown): string {
  if (v === undefined || v === null || v === '') return '';
  if (field.kind === 'phone') {
    const p = v as PhoneValue;
    return [p.number, p.ext && `ext. ${p.ext}`].filter(Boolean).join(' ');
  }
  if (field.kind === 'address') {
    const a = v as AddressValue;
    if (field.apoOnly) return [a.street, a.apoType, a.apoState, a.zip].filter(Boolean).join(' ');
    return [a.street, a.city, a.state, a.zip, a.country && a.country !== 'United States' ? a.country : ''].filter(Boolean).join(', ');
  }
  return typeof v === 'string' ? v : '';
}

const SHORT: Record<string, string> = { phone: 'Phone', email: 'Email', address: 'Address' };

/** Finds a field by id among a scope's fields, inside groups too. */
function findField(fields: Field[], id: string): Field | undefined {
  for (const f of fields) {
    if (f.id === id) return f;
    if (f.kind === 'group') {
      const hit = findField(f.fields, id);
      if (hit) return hit;
    }
  }
  return undefined;
}

export function collectPeople(sections: SectionDef[], all: Record<string, Scope>, asOf: Date): Person[] {
  const byKey = new Map<string, Person>();
  let unnamed = 0;
  walkAnswers(sections, all, asOf, (v) => {
    if (v.field.kind !== 'name') return;
    const f = v.field as NameField;
    if (f.person) return;
    const n = v.scope[f.id] as NameValue | undefined;
    if (!n || typeof n !== 'object' || (!n.first && !n.last)) return;

    const last = v.entries[v.entries.length - 1];
    const parentFields = last ? last.list.fields : v.section.fields;
    const contact: ContactBit[] = [];
    for (const id of f.contactFields ?? []) {
      const cf = findField(parentFields, id);
      if (!cf || !isVisible(cf, v.ctx)) continue;
      const text = contactText(cf, v.scope[id]);
      if (text) contact.push({ label: SHORT[cf.kind] ?? cf.label, text });
    }
    const role = typeof f.role === 'function' ? f.role(v.scope) : f.role ?? (last ? cap(last.list.itemLabel) : f.label);
    const summary = last?.list.summary?.(last.entry, last.index);
    const place: PersonPlace = {
      sectionId: v.section.id,
      sectionTitle: v.section.title,
      slot: `${v.section.id}.${f.id}`,
      role,
      where: [placeLabel(v), summary].filter(Boolean).join(': '),
      path: v.path,
      name: n,
      contact,
    };
    const key = nameKey(n) ?? `unnamed-${unnamed++}`;
    const person = byKey.get(key);
    if (person) person.places.push(place);
    else
      byKey.set(key, {
        key,
        display: displayName(n),
        sortKey: `${clean(n.last)} ${clean(n.first)}`,
        places: [place],
      });
  });
  return [...byKey.values()].sort((a, b) => a.sortKey.localeCompare(b.sortKey));
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
