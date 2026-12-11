import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s29 } from '../src/sections/s29-associations';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (v: Record<string, unknown>) => evaluateSection(s29, { '29': v }, opts);
const allNo = { terroristOrg: 'no', terroristActs: 'no', advocated: 'no', overthrowOrg: 'no', rightsOrg: 'no', overthrowActs: 'no', terroristAssociates: 'no' };

describe('Section 29', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });
  it('is done when every gate is NO', () => {
    expect(run(allNo).status).toBe('done');
  });
  it('needs an entry after a YES, then is done when it is filled', () => {
    const yes = { ...allNo, terroristAssociates: 'yes' };
    expect(run(yes).status).toBe('in-progress');
    expect(run({ ...yes, terroristAssociations: [{ _id: 'a' }] }).status).toBe('in-progress');
    const r = run({ ...yes, terroristAssociations: [{ _id: 'a', explanation: 'x' }] });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });
});

describe('Section 29 organizations', () => {
  it('accepts "No positions held" and "No contributions made"', () => {
    const v = {
      ...allNo,
      rightsOrg: 'yes',
      rightsOrgs: [
        {
          _id: 'o',
          orgName: 'Org',
          orgAddress: { street: '1 Main St', city: 'Austin', state: 'TX', zip: '78701' },
          dates: { from: '2010-01', to: '2011-01' },
          'positions:na': true,
          'contributions:na': true,
          involvement: 'x',
        },
      ],
    };
    expect(run(v).status).toBe('done');
  });
});
