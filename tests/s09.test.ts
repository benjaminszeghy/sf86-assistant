import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s09 } from '../src/sections/s09-citizenship';
import { cityUS, day, fullName, opts } from './helpers-identity';

const run = (v: Record<string, unknown>) => evaluateSection(s09, { '9': v }, opts);

describe('Section 9', () => {
  it('untouched is not started', () => expect(run({}).status).toBe('not-started'));
  it('born in the U.S. is done with nothing else', () => expect(run({ status: 'birthUS' }).status).toBe('done'));
  it('each other status opens its own fields', () => {
    for (const s of ['birthAbroad', 'naturalized', 'derived', 'notCitizen']) {
      expect(run({ status: s }).status, s).toBe('in-progress');
    }
  });
  it('naturalized path completes', () => {
    const v = {
      status: 'naturalized',
      natCertNumber: '12345678',
      natCertDate: day('2015-05-05'),
      natCourtName: 'U.S. District Court',
      natCourtAddress: { street: '1 Main St', city: 'Austin', state: 'TX', zip: '78701' },
      natCertName: fullName,
      natEntryDate: day('2005-01-01'),
      natEntryPlace: cityUS,
      natPriorCountries: [{ _id: 'c', country: 'Canada' }],
      natHasAlienNumber: 'yes',
      natAlienNumber: 'A012345678',
      natBasis: 'own',
    };
    expect(run(v).status).toBe('done');
    expect(run({ ...v, natAlienNumber: undefined }).status).toBe('in-progress');
    expect(run({ ...v, natBasis: 'other' }).status).toBe('in-progress');
  });
  it('born abroad asks for the base only when born on a military installation', () => {
    const v = {
      status: 'birthAbroad',
      abroadDocType: 'FS240',
      abroadDocNumber: 'X1',
      abroadDocDate: day('1990-01-01'),
      abroadDocPlace: { city: 'Berlin', country: 'Germany' },
      abroadDocName: fullName,
      militaryBirth: 'no',
    };
    expect(run(v).status).toBe('done');
    expect(run({ ...v, militaryBirth: 'yes' }).status).toBe('in-progress');
  });
});
