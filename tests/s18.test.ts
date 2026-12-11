import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s18 } from '../src/sections/s18-relatives';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (a: Record<string, unknown>) => evaluateSection(s18, { '18': a }, opts);
const paths = (a: Record<string, unknown>) => run(a).issues.map((i) => i.path);

const base = {
  _id: 'r1',
  type: 'father',
  name: { last: 'Doe', first: 'Sam', nmn: true },
  hasOtherNames: 'no',
  dob: { value: '1960-03-04' },
  pob: { city: 'Austin', state: 'TX' },
  relCitizenship1: 'United States',
};

describe('Section 18', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });

  it('goes in progress with a partial relative and done when filled', () => {
    expect(run({ relativeTypes: ['father'], relatives: [{ _id: 'r1', type: 'father' }] }).status).toBe('in-progress');
    const deceased = { ...base, deceased: 'yes' };
    expect(run({ relativeTypes: ['father'], relatives: [deceased] }).issues).toEqual([]);
    const living = { ...base, deceased: 'no', address: { street: '1 Main', city: 'Austin', state: 'TX', zip: '78701' }, addressHasApo: 'no' };
    expect(run({ relativeTypes: ['father'], relatives: [living] }).status).toBe('done');
  });

  it("asks the mother's maiden name only for a mother", () => {
    expect(paths({ relatives: [{ ...base, type: 'mother' }] })).toContain('relatives.0.maidenStatus');
    expect(paths({ relatives: [base] })).not.toContain('relatives.0.maidenStatus');
  });

  it('asks 18.3 citizenship documents for a foreign-born U.S. citizen', () => {
    const r = { ...base, pob: { city: 'Lyon', country: 'France' }, deceased: 'yes' };
    expect(paths({ relatives: [r] })).toContain('relatives.0.citDocType');
    expect(paths({ relatives: [{ ...r, type: 'fatherInLaw' }] })).not.toContain('relatives.0.citDocType');
    const nat = { ...r, citDocType: 'natCert', citDocNumber: 'X1' };
    expect(paths({ relatives: [nat] })).toContain('relatives.0.courtName');
  });

  it('asks 18.4 documents and contact details for a non-citizen in the U.S.', () => {
    const r = { ...base, relCitizenship1: 'Mexico', deceased: 'no', address: { street: '1 Main', city: 'Austin', state: 'TX', zip: '78701' } };
    const p = paths({ relatives: [r] });
    expect(p).toContain('relatives.0.resDocType');
    expect(p).toContain('relatives.0.contactFrequency');
  });

  it('asks 18.5 contact details but no documents for a non-citizen abroad', () => {
    const r = { ...base, relCitizenship1: 'Mexico', deceased: 'no', address: { street: 'Calle 1', city: 'Puebla', country: 'Mexico' } };
    const p = paths({ relatives: [r] });
    expect(p).not.toContain('relatives.0.resDocType');
    expect(p).toContain('relatives.0.contactMethods');
    expect(p).toContain('relatives.0.affiliated');
  });
});
