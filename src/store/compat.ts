/**
 * Saved-file compatibility checks.
 *
 * Answers are stored by field id, so renaming or removing a field id, a section id,
 * or an option value silently orphans answers in files people saved earlier. These
 * helpers let the tests prove that every answer in an old export still maps onto
 * the current schema after `migrate()`. See tests/compat.test.ts.
 */
import type { Field, Scope, SectionDef } from '../schema/types';
import { COUNTRIES, US_STATES } from '../schema/places';

const DATE_KEYS = ['value', 'est'];
const RANGE_KEYS = ['from', 'fromEst', 'to', 'toEst', 'present'];
const NAME_KEYS = ['last', 'first', 'middle', 'suffix', 'nmn', 'initialsOnly'];
const ADDRESS_KEYS = ['street', 'city', 'state', 'zip', 'county', 'country', 'apoType', 'apoState'];
const PHONE_KEYS = ['number', 'ext', 'international', 'time'];

/** Fields that store a value in a scope, with groups flattened into their parent scope. */
function scopeFields(fields: Field[]): Field[] {
  return fields.flatMap((f) => (f.kind === 'group' ? scopeFields(f.fields) : f.kind === 'info' ? [] : [f]));
}

/**
 * Every answer path that the current schema does not recognize, such as
 * "20B.advice[0].organisation" or "11.residences[0].type = 'own'".
 */
export function unknownAnswerPaths(answers: Record<string, Scope>, sections: SectionDef[]): string[] {
  const out: string[] = [];
  for (const [sid, scope] of Object.entries(answers)) {
    const def = sections.find((s) => s.id === sid);
    if (!def) {
      out.push(`${sid} (unknown section)`);
      continue;
    }
    checkScope(scope, def.fields, sid, out, false);
  }
  return out;
}

function checkScope(scope: Scope, fields: Field[], at: string, out: string[], isEntry: boolean) {
  const byId = new Map(scopeFields(fields).map((f) => [f.id, f]));
  for (const [key, value] of Object.entries(scope)) {
    if (isEntry && key === '_id') continue;
    const [base, suffix] = key.split(':');
    const f = byId.get(base);
    const path = `${at}.${key}`;
    if (!f || (suffix && suffix !== 'na' && suffix !== 'est')) {
      out.push(path);
      continue;
    }
    if (suffix) continue;
    checkValue(f, value, path, out);
  }
}

function checkKeys(value: unknown, keys: string[], path: string, out: string[]) {
  if (!value || typeof value !== 'object') return out.push(`${path} (not an object)`);
  for (const k of Object.keys(value)) if (!keys.includes(k)) out.push(`${path}.${k}`);
}

function checkValue(f: Field, value: unknown, path: string, out: string[]) {
  switch (f.kind) {
    case 'list':
      if (!Array.isArray(value)) return void out.push(`${path} (not a list)`);
      value.forEach((e, i) => checkScope(e as Scope, f.fields, `${path}[${i}]`, out, true));
      return;
    case 'yesno': {
      const ok = ['yes', 'no', ...(f.allowUnknown ? ['unknown'] : [])];
      if (!ok.includes(value as string)) out.push(`${path} = ${JSON.stringify(value)}`);
      return;
    }
    case 'radio':
    case 'select':
      if (!(f.options ?? []).some((o) => o.value === value)) out.push(`${path} = ${JSON.stringify(value)}`);
      return;
    case 'checkboxes':
      for (const v of (value as string[]) ?? []) if (!f.options.some((o) => o.value === v)) out.push(`${path} = ${JSON.stringify(v)}`);
      return;
    case 'state':
      if (!US_STATES.some((s) => s.value === value)) out.push(`${path} = ${JSON.stringify(value)}`);
      return;
    case 'country':
      if (!COUNTRIES.includes(value as string)) out.push(`${path} = ${JSON.stringify(value)}`);
      return;
    case 'date':
      return void checkKeys(value, DATE_KEYS, path, out);
    case 'daterange':
      return void checkKeys(value, RANGE_KEYS, path, out);
    case 'name':
      return void checkKeys(value, NAME_KEYS, path, out);
    case 'address':
      return void checkKeys(value, ADDRESS_KEYS, path, out);
    case 'phone':
      return void checkKeys(value, PHONE_KEYS, path, out);
    default:
      return;
  }
}

/**
 * A file with every field of every section answered (show-if conditions ignored),
 * one entry per list. Used to produce tests/fixtures/export-vN.json.
 */
export function fillEverything(sections: SectionDef[]): Record<string, Scope> {
  let n = 0;
  const id = () => `e${++n}`;
  const fill = (fields: Field[], isEntry: boolean): Scope => {
    const scope: Scope = isEntry ? { _id: id() } : {};
    for (const f of scopeFields(fields)) {
      if ('naLabel' in f && f.naLabel) scope[`${f.id}:na`] = true;
      if ('allowEst' in f && f.allowEst && (f.kind === 'money' || f.kind === 'number')) scope[`${f.id}:est`] = true;
      scope[f.id] = sample(f, fill);
    }
    return scope;
  };
  const out: Record<string, Scope> = {};
  for (const s of sections) if (!s.draft) out[s.id] = fill(s.fields, false);
  return out;
}

function sample(f: Field, fill: (fields: Field[], isEntry: boolean) => Scope): unknown {
  switch (f.kind) {
    case 'list':
      return [fill(f.fields, true)];
    case 'yesno':
      return 'yes';
    case 'radio':
    case 'select':
      return f.options?.[0]?.value;
    case 'checkboxes':
      return f.options.map((o) => o.value);
    case 'state':
      return 'VA';
    case 'country':
      return 'Germany';
    case 'ssn':
      return '123456789';
    case 'number':
    case 'money':
      return '100';
    case 'email':
      return 'person@example.com';
    case 'date':
      return { value: f.precision === 'month' ? '2020-01' : '2020-01-15', est: true };
    case 'daterange':
      return f.precision === 'month'
        ? { from: '2019-01', fromEst: true, to: '2020-01', toEst: true }
        : { from: '2019-01-15', fromEst: true, to: '2020-01-15', toEst: true };
    case 'name':
      return { last: 'Doe', first: 'Jane', middle: 'Q', suffix: 'Jr', nmn: true, initialsOnly: true };
    case 'address':
      return { street: '1 Main St', city: 'Arlington', state: 'VA', zip: '22201', county: 'Arlington', country: 'United States', apoType: 'APO', apoState: 'AE' };
    case 'phone':
      return { number: '7035550100', ext: '12', international: true, time: 'both' };
    default:
      return 'Sample text';
  }
}
