import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s28 } from '../src/sections/s28-civil-court';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (v: Record<string, unknown>) => evaluateSection(s28, { '28': v }, opts);
const allNo = { civilActions: 'no' };

describe('Section 28', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });
  it('is done when every gate is NO', () => {
    expect(run(allNo).status).toBe('done');
  });
  it('needs an entry after a YES, then is done when it is filled', () => {
    const yes = { ...allNo, civilActions: 'yes' };
    expect(run(yes).status).toBe('in-progress');
    expect(run({ ...yes, actions: [{ _id: 'a' }] }).status).toBe('in-progress');
    const r = run({ ...yes, actions: [{ _id: 'a', date: { value: '2019-05' }, courtName: 'Court', courtAddress: { street: '1 Main St', city: 'Austin', state: 'TX', zip: '78701' }, nature: 'n', results: 'r', parties: 'p' }] });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });
});
