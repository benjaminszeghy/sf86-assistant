import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s26 } from '../src/sections/s26-financial';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (v: Record<string, unknown>, trusted = true) => evaluateSection(s26, { '26': v }, { ...opts, trusted });
const allNo = {
  bankruptcy: 'no',
  gambling: 'no',
  taxes: 'no',
  cardMisuse: 'no',
  counseling: 'no',
  delinquent: 'no',
  otherDebts: 'no',
};
const addr = { street: '1 Main St', city: 'Austin', state: 'TX', zip: '78701' };
const person = { last: 'Doe', first: 'Jane', nmn: true };

describe('Section 26', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });
  it('is done when every gate is NO', () => {
    expect(run(allNo).status).toBe('done');
  });
  it('walks a 26.7 debt from YES to done', () => {
    const yes = { ...allNo, otherDebts: 'yes' };
    expect(run(yes).status).toBe('in-progress');
    const debt = {
      _id: 'd',
      types: ['collection'],
      owedTo: 'Acme Collections',
      amount: '1200',
      accounts: '1234',
      reason: 'r',
      status: 's',
      began: { value: '2021-02' },
      'resolved:na': true,
      actions: 'a',
    };
    expect(run({ ...yes, otherDelinquencies: [{ _id: 'd', owedTo: 'Acme' }] }).status).toBe('in-progress');
    const r = run({ ...yes, otherDelinquencies: [debt] });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
    // Account numbers are sensitive: not counted when the browser is not trusted.
    const { accounts: _skip, ...noAccounts } = debt;
    expect(run({ ...yes, otherDelinquencies: [noAccounts] }, false).status).toBe('done');
  });
  it('asks for the trustee only for Chapter 13', () => {
    const b = {
      _id: 'b',
      chapter: 'ch7',
      docket: '12-345',
      filed: { value: '2021-01' },
      'discharged:na': true,
      amount: '5000',
      recordedUnder: person,
      courtName: 'U.S. Bankruptcy Court',
      courtAddress: addr,
      allDischarged: 'yes',
      allDischargedExplain: 'All discharged.',
    };
    const v = { ...allNo, bankruptcy: 'yes', bankruptcies: [b] };
    expect(run(v).status).toBe('done');
    const ch13 = run({ ...v, bankruptcies: [{ ...b, chapter: 'ch13' }] });
    expect(ch13.issues.map((i) => i.path)).toEqual(['bankruptcies.0.trusteeName', 'bankruptcies.0.trusteeAddress']);
  });
});
