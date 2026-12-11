/**
 * Builds "every field filled" answers from the current schema, ignoring
 * showIf, so a frozen copy exercises every stored key. Variant k picks the
 * k-th option of every choice field (wrapping), so freezing all variants
 * covers every option value. Variants 0 and 1 fill everything (with
 * different shapes: U.S./foreign, to/present, NMN...); later variants only
 * fill choice fields, to keep the frozen file small.
 */
import type { Field, Scope, SectionDef } from '../../src/schema/types';
import { optionValues, scopeFields, type Answers } from '../../src/store/compat';

export function variantCount(sections: SectionDef[]): number {
  let n = 1;
  const visit = (fields: Field[]) => {
    for (const f of scopeFields(fields)) {
      const opts = optionValues(f);
      if (opts && f.kind !== 'checkboxes') n = Math.max(n, opts.length);
      if (f.kind === 'list') visit(f.fields);
    }
  };
  sections.forEach((s) => visit(s.fields));
  return n;
}

export function sampleAnswers(sections: SectionDef[], variant = 0): Answers {
  const out: Answers = {};
  for (const s of sections) if (!s.draft) out[s.id] = fill(s.fields, `${s.id}`, variant, variant >= 2);
  return out;
}

const CHOICE = new Set(['yesno', 'radio', 'select', 'list']);

function fill(fields: Field[], path: string, k: number, choicesOnly: boolean): Scope {
  const scope: Scope = {};
  const odd = k % 2 === 1;
  for (const f of scopeFields(fields)) {
    const tag = `${path}.${f.id}`;
    if (choicesOnly && !CHOICE.has(f.kind)) continue;
    if ('naLabel' in f && f.naLabel && odd) scope[`${f.id}:na`] = true;
    if ('allowEst' in f && f.allowEst && f.kind !== 'date') scope[`${f.id}:est`] = true;
    switch (f.kind) {
      case 'text':
      case 'textarea':
        scope[f.id] = `${tag} v${k}`;
        break;
      case 'email':
        scope[f.id] = `v${k}@example.com`;
        break;
      case 'number':
      case 'money':
        scope[f.id] = String(1000 + k);
        break;
      case 'ssn':
        scope[f.id] = '123456789';
        break;
      case 'country':
        scope[f.id] = odd ? 'Germany' : 'United States';
        break;
      case 'state':
        scope[f.id] = odd ? 'TX' : 'CA';
        break;
      case 'yesno':
      case 'radio':
      case 'select': {
        const opts = optionValues(f)!;
        if (opts.length) scope[f.id] = opts[k % opts.length];
        break;
      }
      case 'checkboxes':
        scope[f.id] = optionValues(f)!;
        break;
      case 'date':
        scope[f.id] = { value: f.precision === 'month' ? '2019-03' : '2019-03-15', est: odd || undefined };
        break;
      case 'daterange':
        scope[f.id] =
          f.precision === 'month'
            ? { from: '2018-01', fromEst: true, ...(odd ? { present: true } : { to: '2020-06', toEst: true }) }
            : { from: '2018-01-02', ...(odd ? { present: true } : { to: '2020-06-30' }) };
        break;
      case 'name':
        scope[f.id] = { last: 'Doe', first: 'Jane', ...(odd ? { nmn: true } : { middle: 'Q', suffix: 'Jr' }), initialsOnly: odd };
        break;
      case 'address':
        scope[f.id] = f.apoOnly
          ? { street: 'Unit 1 Box 2', apoType: 'APO', apoState: 'AE', zip: '09001' }
          : odd
            ? { street: 'Hauptstr. 1', city: 'Berlin', country: 'Germany' }
            : { street: '1 Main St', city: 'Denver', state: 'CO', zip: '80202', county: 'Denver', country: 'United States' };
        break;
      case 'phone':
        scope[f.id] = { number: '3035550100', ext: '12', international: odd, time: odd ? 'night' : 'day' };
        break;
      case 'list':
        scope[f.id] = (choicesOnly ? [0] : [0, 1]).map((i) => ({
          _id: `${f.id}-${k}-${i}`,
          ...fill(f.fields, `${tag}[${i}]`, k + i, choicesOnly),
        }));
        break;
    }
  }
  return scope;
}
