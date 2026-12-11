import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s25 } from '../src/sections/s25-investigations';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (v: Record<string, unknown>) => evaluateSection(s25, { '25': v }, opts);
const allNo = { investigated: 'no', denied: 'no', debarred: 'no' };

describe('Section 25', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });
  it('is done when every gate is NO', () => {
    expect(run(allNo).status).toBe('done');
  });
  it('needs an entry after a YES, then is done when it is filled', () => {
    const yes = { ...allNo, debarred: 'yes' };
    expect(run(yes).status).toBe('in-progress');
    expect(run({ ...yes, debarments: [{ _id: 'a' }] }).status).toBe('in-progress');
    const r = run({ ...yes, debarments: [{ _id: 'a', agency: 'OPM', date: { value: '2020-03' }, explanation: 'x' }] });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });
});

describe('Section 25.1 investigations', () => {
  const base = { investigated: 'yes', denied: 'no', debarred: 'no' };
  it('asks for the bureau only for Treasury or DHS and accepts "I don\'t know" dates', () => {
    const entry = { _id: 'i', agency: 'dhs', level: 'secret', 'completed:na': true, granted: { value: '2018-06', est: true } };
    const r = run({ ...base, investigations: [entry] });
    expect(r.issues.map((i) => i.path)).toEqual(['investigations.0.agencyBureau']);
    expect(run({ ...base, investigations: [{ ...entry, agencyBureau: 'CBP' }] }).status).toBe('done');
    expect(run({ ...base, investigations: [{ ...entry, agency: 'dod' }] }).status).toBe('done');
  });
});
