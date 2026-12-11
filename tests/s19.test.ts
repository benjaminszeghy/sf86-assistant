import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s19 } from '../src/sections/s19-foreign-contacts';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (a: Record<string, unknown>) => evaluateSection(s19, { '19': a }, opts);

describe('Section 19', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });

  it('is done when the gate is NO', () => {
    expect(run({ hasContacts: 'no' }).status).toBe('done');
  });

  it('needs a contact on YES and is done once the contact is filled', () => {
    expect(run({ hasContacts: 'yes' }).status).toBe('in-progress');
    const contact = {
      _id: 'c1',
      'name:na': true,
      nameUnknown: 'Met once a year at a conference; never learned the family name',
      firstContact: { value: '2021-05' },
      lastContact: { value: '2026-10' },
      methods: ['inPerson', 'electronic'],
      frequency: 'annually',
      relationship: ['professional'],
      hasOtherNames: 'no',
      'dob:na': true,
      'pob:na': true,
      'address:na': true,
      hasApo: 'unknown',
      citizenship1: 'Germany',
      'employer:na': true,
      'employerAddress:na': true,
      affiliated: 'no',
    };
    const partial = run({ hasContacts: 'yes', contacts: [{ ...contact, affiliated: 'yes' }] });
    expect(partial.status).toBe('in-progress');
    expect(partial.issues.map((i) => i.path)).toEqual(['contacts.0.affiliationDescription']);
    const done = run({ hasContacts: 'yes', contacts: [contact] });
    expect(done.issues).toEqual([]);
    expect(done.status).toBe('done');
  });
});
