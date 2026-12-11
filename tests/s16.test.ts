import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s16 } from '../src/sections/s16-people';
import { addr, opts, person, phone } from './_history-fixtures';

const run = (v: Record<string, unknown>) => evaluateSection(s16, { '16': v }, opts);
const p = (id: string, from: string) => ({
  _id: id,
  name: person,
  datesKnown: { from, present: true },
  relationship: ['friend'],
  'rankTitle:na': true,
  address: addr,
  'email:na': true,
  phone,
  'mobile:na': true,
});

describe('Section 16', () => {
  it('is not started when untouched', () => expect(run({}).status).toBe('not-started'));
  it('needs exactly three people', () => {
    const r = run({ people: [p('a', '2010-01')] });
    expect(r.status).toBe('in-progress');
    expect(r.issues.some((i) => i.message.includes('3 persons') || i.message.includes('Add 3'))).toBe(true);
  });
  it('is done with three people covering 7 years', () => {
    expect(run({ people: [p('a', '2010-01'), p('b', '2015-01'), p('c', '2020-01')] }).status).toBe('done');
  });
  it('flags a gap when the combined association is under 7 years', () => {
    expect(run({ people: [p('a', '2022-01'), p('b', '2023-01'), p('c', '2024-01')] }).status).toBe('attention');
  });
});
