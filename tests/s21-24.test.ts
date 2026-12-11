import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import type { SectionDef } from '../src/schema/types';
import { s21 } from '../src/sections/s21-psychological-health';
import { s22 } from '../src/sections/s22-police-record';
import { s23 } from '../src/sections/s23-illegal-drugs';
import { s24 } from '../src/sections/s24-alcohol';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (def: SectionDef, answers: Record<string, unknown>) =>
  evaluateSection(def, { [def.id]: answers }, opts);

const usAddr = { street: '1 Main St', city: 'Springfield', state: 'IL', zip: '62701', country: 'United States' };
const usPlace = { city: 'Springfield', county: 'Sangamon', state: 'IL', zip: '62701', country: 'United States' };
const person = { last: 'Doe', first: 'Pat', nmn: true };
const phone = { number: '2175550100', time: 'day' };
const month = (value: string) => ({ value });

function gatesNo(def: SectionDef): Record<string, string> {
  const out: Record<string, string> = {};
  for (const g of def.fields) if (g.kind === 'group') for (const f of g.fields) if (f.id.startsWith('has')) out[f.id] = 'no';
  return out;
}

describe.each([s21, s22, s23, s24])('Section $id', (def) => {
  it('is not started when untouched', () => {
    expect(run(def, {}).status).toBe('not-started');
  });
  it('is done when every gate is NO', () => {
    const r = run(def, gatesNo(def));
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });
});

describe('Section 21', () => {
  it('21C hospitalization goes in progress, then done', () => {
    const base = { ...gatesNo(s21), has21C: 'yes' };
    const stay: Record<string, unknown> = { _id: 'h1', dates: { from: '2015-01', to: '2015-02' } };
    expect(run(s21, { ...base, hospitalizations: [stay] }).status).toBe('in-progress');
    Object.assign(stay, { facility: 'General Hospital', facilityAddress: usAddr, admission: 'voluntary', explanation: 'Short stay.' });
    expect(run(s21, { ...base, hospitalizations: [stay] }).status).toBe('done');
  });
  it('asks 21E follow-up on not following treatment only when 21A-21D are all NO', () => {
    const provider = {
      _id: 'p1',
      dates: { from: '2020-01', present: true },
      proName: person,
      proPhone: phone,
      proAddress: usAddr,
      'facilityName:na': true,
      'facilityAddress:na': true,
      'facilityPhone:na': true,
    };
    const cond = { _id: 'c1', treatment: 'yes', providers: [provider] };
    const all = { ...gatesNo(s21), has21E: 'yes', conditions21E: [cond] };
    expect(run(s21, all).issues.map((i) => i.path)).toContain('conditions21E.0.notFollowed');
    const withD = { ...all, has21D: 'yes', diagnoses: [], inTreatment: 'no', changedTreatment: 'no' };
    expect(run(s21, withD).issues.map((i) => i.path)).not.toContain('conditions21E.0.notFollowed');
    expect(run(s21, { ...all, conditions21E: [{ ...cond, notFollowed: 'no' }] }).status).toBe('done');
  });
});

describe('Section 22', () => {
  it('22.1 offense with a charge and sentence goes in progress, then done', () => {
    const offense: Record<string, unknown> = { _id: 'o1', date: month('2022-03'), description: 'Example offense' };
    const base = { ...gatesNo(s22), has22_1: 'yes' };
    expect(run(s22, { ...base, offenses22_1: [offense] }).status).toBe('in-progress');
    Object.assign(offense, {
      location: usPlace,
      arrested: 'no',
      charged: 'yes',
      court: 'County Court',
      courtLocation: usPlace,
      charges: [{ _id: 'c1', level: 'Misdemeanor', charge: 'Example', outcome: 'Fined', date: month('2022-05') }],
      sentenced: 'yes',
      sentenceDescription: 'Fine',
      over1Year: 'no',
      incarcerated1Year: 'no',
      'incarcerationDates:na': true,
      'probationDates:na': true,
    });
    const r = run(s22, { ...base, offenses22_1: [offense] });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });
});

describe('Section 23', () => {
  it('23.1 drug use entry goes in progress, then done', () => {
    const use: Record<string, unknown> = { _id: 'u1', drugType: 'thc' };
    const base = { ...gatesNo(s23), has23_1: 'yes' };
    expect(run(s23, { ...base, use23_1: [use] }).status).toBe('in-progress');
    Object.assign(use, {
      firstUse: month('2020-06'),
      lastUse: month('2021-01'),
      nature: 'Twice, socially.',
      publicSafety: 'no',
      clearance: 'no',
      future: 'no',
      futureExplanation: 'No interest.',
    });
    expect(run(s23, { ...base, use23_1: [use] }).status).toBe('done');
  });
});

describe('Section 24', () => {
  it('24.2 with treatment taken goes in progress, then done', () => {
    const inst: Record<string, unknown> = { _id: 'i1', orderedBy: ['employer'], tookAction: 'yes' };
    const base = { ...gatesNo(s24), has24_2: 'yes' };
    expect(run(s24, { ...base, ordered24_2: [inst] }).status).toBe('in-progress');
    Object.assign(inst, {
      providerName: person,
      providerAddress: usAddr,
      providerPhone: phone,
      dates: { from: '2019-01', to: '2019-03' },
      completed: 'yes',
    });
    expect(run(s24, { ...base, ordered24_2: [inst] }).status).toBe('done');
  });
});
