import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s27 } from '../src/sections/s27-it-systems';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (v: Record<string, unknown>) => evaluateSection(s27, { '27': v }, opts);
const allNo = { illegalAccess: 'no', illegalModification: 'no', unauthorizedMedia: 'no' };

describe('Section 27', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });
  it('is done when every gate is NO', () => {
    expect(run(allNo).status).toBe('done');
  });
  it('needs an entry after a YES, then is done when it is filled', () => {
    const yes = { ...allNo, illegalAccess: 'yes' };
    expect(run(yes).status).toBe('in-progress');
    expect(run({ ...yes, accessIncidents: [{ _id: 'a' }] }).status).toBe('in-progress');
    const r = run({ ...yes, accessIncidents: [{ _id: 'a', date: { value: '2022-01' }, location: { street: '1 Main St', city: 'Austin', state: 'TX', zip: '78701' }, nature: 'x', action: 'y' }] });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });
});
