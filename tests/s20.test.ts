import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s20A } from '../src/sections/s20A-foreign-activities';
import { s20B } from '../src/sections/s20B-foreign-business';
import { s20C } from '../src/sections/s20C-foreign-travel';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const name = { last: 'Garcia', first: 'Ana', nmn: true };
const addr = { street: 'Calle Mayor 1', city: 'Madrid', country: 'Spain' };

describe('Section 20A', () => {
  const noAll = { hasInterests: 'no', hasControlled: 'no', hasRealEstate: 'no', hasBenefits: 'no', hasSupport: 'no' };
  it('starts not-started', () => {
    expect(evaluateSection(s20A, {}, opts).status).toBe('not-started');
  });
  it('is done when every gate is NO', () => {
    expect(evaluateSection(s20A, { '20A': noAll }, opts).status).toBe('done');
  });
  it('goes in-progress then done for a foreign benefit', () => {
    const benefit: Record<string, unknown> = { _id: 'b1', who: ['self'], frequencyKind: 'onetime', benefitType: 'Educational' };
    const partial = evaluateSection(s20A, { '20A': { ...noAll, hasBenefits: 'yes', benefits: [benefit] } }, opts);
    expect(partial.status).toBe('in-progress');
    // Only the one-time group is asked for.
    expect(partial.issues.some((i) => i.path.includes('futureCountry'))).toBe(false);
    Object.assign(benefit, {
      onetimeCountry: 'Germany',
      onetimeReceived: { value: '2022-05-01' },
      onetimeValue: '5000',
      onetimeReason: 'Exchange scholarship',
      onetimeObligated: 'no',
    });
    expect(evaluateSection(s20A, { '20A': { ...noAll, hasBenefits: 'yes', benefits: [benefit] } }, opts).status).toBe('done');
  });
  it('asks for co-owners and disposal details only when relevant', () => {
    const interest = {
      _id: 'i1',
      who: ['self'],
      type: 'Bank account',
      howAcquired: 'Opened while studying abroad',
      acquired: { value: '2018-09-01' },
      cost: '0',
      value: '1200',
      'relinquished:na': true,
      hasCoOwners: 'no',
    };
    expect(evaluateSection(s20A, { '20A': { ...noAll, hasInterests: 'yes', interests: [interest] } }, opts).status).toBe('done');
    const sold = { ...interest, 'relinquished:na': undefined, relinquished: { value: '2021-01-01' } };
    const r = evaluateSection(s20A, { '20A': { ...noAll, hasInterests: 'yes', interests: [sold] } }, opts);
    expect(r.issues.map((i) => i.path)).toContain('interests.0.disposedExplanation');
  });
});

describe('Section 20A.5', () => {
  it('completes a supported foreign national entry', () => {
    const noAll = { hasInterests: 'no', hasControlled: 'no', hasRealEstate: 'no', hasBenefits: 'no', hasSupport: 'yes' };
    const person = { _id: 'p1', name, address: addr, relationship: 'Cousin', amount: '3000', frequency: 'Yearly', citizenship1: 'Spain' };
    expect(evaluateSection(s20A, { '20A': { ...noAll, supported: [person] } }, opts).status).toBe('done');
  });
});

describe('Section 20B', () => {
  const gates = ['hasAdvice', 'hasGovRequest', 'hasJobOffer', 'hasVenture', 'hasEvent', 'hasGovContact', 'hasSponsored', 'hasOffice', 'hasVoted'];
  const noAll = Object.fromEntries(gates.map((g) => [g, 'no']));
  it('starts not-started', () => {
    expect(evaluateSection(s20B, {}, opts).status).toBe('not-started');
  });
  it('is done when all nine gates are NO', () => {
    expect(evaluateSection(s20B, { '20B': noAll }, opts).status).toBe('done');
  });
  it('goes in-progress then done for a conference with follow-up contacts', () => {
    const event: Record<string, unknown> = { _id: 'e1', event: 'Robotics expo', city: 'Tokyo', country: 'Japan', hasContacts: 'yes' };
    const answers = () => ({ '20B': { ...noAll, hasEvent: 'yes', events: [event] } });
    expect(evaluateSection(s20B, answers(), opts).status).toBe('in-progress');
    Object.assign(event, {
      dates: { from: '2023-04', to: '2023-04' },
      purpose: 'Present a paper',
      sponsor: 'IEEE',
      contacts: [{ _id: 'c1', explanation: 'Emailed a researcher about the paper' }],
    });
    expect(evaluateSection(s20B, answers(), opts).status).toBe('done');
  });
  it('lists foreign votes', () => {
    const vote = { _id: 'v1', country: 'Canada', date: { value: '2019-10' }, reason: 'Dual citizen', eligibility: 'Still eligible' };
    expect(evaluateSection(s20B, { '20B': { ...noAll, hasVoted: 'yes', votes: [vote] } }, opts).status).toBe('done');
  });
});

describe('Section 20C', () => {
  it('starts not-started', () => {
    expect(evaluateSection(s20C, {}, opts).status).toBe('not-started');
  });
  it('is done when there was no travel', () => {
    expect(evaluateSection(s20C, { '20C': { traveled: 'no' } }, opts).status).toBe('done');
  });
  it('is done when travel was solely on government orders', () => {
    expect(evaluateSection(s20C, { '20C': { traveled: 'yes', solelyGov: 'yes' } }, opts).status).toBe('done');
  });
  it('goes in-progress then done for a trip', () => {
    const trip: Record<string, unknown> = { _id: 't1', country: 'Spain', dates: { from: '2024-06', to: '2024-06' } };
    const answers = () => ({ '20C': { traveled: 'yes', solelyGov: 'no', trips: [trip] } });
    expect(evaluateSection(s20C, answers(), opts).status).toBe('in-progress');
    Object.assign(trip, {
      days: '6-10',
      purpose: ['tourism'],
      detained: 'no',
      police: 'yes',
      policeExplain: 'Reported a stolen wallet',
      intelContact: 'no',
      ciIssues: 'no',
      undueInterest: 'no',
      soughtInfo: 'no',
      coerced: 'no',
    });
    expect(evaluateSection(s20C, answers(), opts).status).toBe('done');
  });
  it('asks for trips once travel was not solely official', () => {
    const r = evaluateSection(s20C, { '20C': { traveled: 'yes', solelyGov: 'no' } }, opts);
    expect(r.issues.map((i) => i.path)).toContain('trips');
  });
});
