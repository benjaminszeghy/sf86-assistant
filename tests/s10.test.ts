import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s10 } from '../src/sections/s10-dual-citizenship';
import { day, fullName, opts } from './helpers-identity';

const run = (v: Record<string, unknown>) => evaluateSection(s10, { '10': v }, opts);

describe('Section 10', () => {
  it('untouched is not started', () => expect(run({}).status).toBe('not-started'));
  it('both gates NO is done', () => expect(run({ hasDual: 'no', hasForeignPassport: 'no' }).status).toBe('done'));
  it('one gate answered is still in progress', () => expect(run({ hasDual: 'no' }).status).toBe('in-progress'));
  it('passport with travel list', () => {
    const passport = {
      _id: 'p',
      country: 'Ireland',
      issueDate: day('2018-03-01'),
      place: { city: 'Dublin', country: 'Ireland' },
      passportName: fullName,
      number: 'P1234567',
      expirationDate: day('2028-03-01'),
      usedForTravel: 'yes',
    };
    const base = { hasDual: 'no', hasForeignPassport: 'yes' };
    expect(run({ ...base, passports: [passport] }).status).toBe('in-progress');
    const trips = [{ _id: 't', country: 'France', dates: { from: '2019-06', to: '2019-07' } }];
    expect(run({ ...base, passports: [{ ...passport, trips }] }).status).toBe('done');
    expect(run({ ...base, passports: [{ ...passport, usedForTravel: 'no' }] }).status).toBe('done');
  });
  it('citizenship explanations follow the yes/no answers', () => {
    const c = {
      _id: 'c',
      country: 'Ireland',
      howAcquired: 'By birth to an Irish parent',
      dates: { from: '1990-01', present: true },
      renounced: 'no',
      currentlyHold: 'yes',
    };
    const base = { hasDual: 'yes', hasForeignPassport: 'no' };
    expect(run({ ...base, citizenships: [c] }).status).toBe('in-progress');
    const full = { ...c, renouncedExplanation: 'No plans to', currentlyHoldExplanation: 'Still valid' };
    expect(run({ ...base, citizenships: [full] }).status).toBe('done');
  });
});
