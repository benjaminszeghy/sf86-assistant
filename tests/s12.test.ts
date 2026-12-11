import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s12 } from '../src/sections/s12-schools';
import { addr, opts, person, phone } from './_history-fixtures';

const run = (v: Record<string, unknown>) => evaluateSection(s12, { '12': v }, opts);

describe('Section 12', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });
  it('is done when both gates are NO', () => {
    expect(run({ attendedLast10: 'no', degreeOver10: 'no' }).status).toBe('done');
  });
  it('asks for schools when either gate is YES', () => {
    expect(run({ attendedLast10: 'no', degreeOver10: 'yes' }).status).toBe('in-progress');
  });
  it('goes in-progress then done for a recent school with a verifier and a degree', () => {
    const school = {
      _id: 'a',
      dates: { from: '2020-09', to: '2024-05' },
      schoolType: 'college',
      schoolName: 'State University',
      schoolAddress: addr,
      receivedDegree: 'yes',
      degrees: [{ _id: 'd', degree: 'bachelors', dateAwarded: { value: '2024-05' } }],
    };
    const partial = run({ attendedLast10: 'yes', degreeOver10: 'no', schools: [school] });
    expect(partial.status).toBe('in-progress');
    expect(partial.issues.some((i) => i.path === 'schools.0.verifierName')).toBe(true);
    const full = run({
      attendedLast10: 'yes',
      degreeOver10: 'no',
      schools: [{ ...school, verifierName: person, verifierAddress: addr, verifierPhone: phone, 'verifierEmail:na': true }],
    });
    expect(full.issues).toEqual([]);
    expect(full.status).toBe('done');
  });
  it('does not ask for a verifier for schools finished more than 3 years ago', () => {
    const r = run({
      attendedLast10: 'no',
      degreeOver10: 'yes',
      schools: [
        { _id: 'a', dates: { from: '2008-09', to: '2012-05' }, schoolType: 'college', schoolName: 'X', schoolAddress: addr, receivedDegree: 'no' },
      ],
    });
    expect(r.status).toBe('done');
  });
});
