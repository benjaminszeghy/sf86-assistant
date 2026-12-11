import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s13A } from '../src/sections/s13a-employment';
import { addr, opts, person, phone } from './_history-fixtures';

const run = (v: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
  evaluateSection(s13A, { '13A': v, ...extra }, opts);

const job = {
  _id: 'j',
  activity: 'nongov',
  dates: { from: '2016-12', present: true },
  status: 'fullTime',
  employerName: 'XY Plumbing',
  positionTitle: 'Plumber',
  employerAddress: addr,
  employerPhone: phone,
  differentAddress: 'no',
  supervisorName: person,
  supervisorTitle: 'Foreman',
  supervisorPhone: phone,
  'supervisorEmail:na': true,
  supervisorAddress: addr,
  incidentGate: 'no',
  disciplineGate: 'no',
};

describe('Section 13A', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });
  it('goes in-progress then done for a current job covering 10 years', () => {
    expect(run({ activities: [{ _id: 'j', activity: 'nongov', dates: job.dates }] }).status).toBe('in-progress');
    const r = run({ activities: [job] });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });
  it('shows only the unemployment questions for unemployment', () => {
    const r = run({ activities: [{ _id: 'u', activity: 'unemployment', dates: { from: '2016-01', present: true } }] });
    const paths = r.issues.map((i) => i.path);
    expect(paths).toContain('activities.0.unemploymentVerifierName');
    expect(paths).not.toContain('activities.0.status');
    expect(paths).not.toContain('activities.0.reasonForLeaving');
    expect(paths).not.toContain('activities.0.supervisorName');
  });
  it('asks for incident details only when the 7-year question is YES', () => {
    const r = run({ activities: [{ ...job, incidentGate: 'yes', incidentTypes: ['fired'] }] });
    expect(r.issues.map((i) => i.path)).toEqual(['activities.0.firedReason', 'activities.0.firedDate']);
  });
  it('skips the 7-year questions and asks the reason for leaving on an old job', () => {
    const old = { ...job, dates: { from: '2010-01', to: '2018-06' } };
    delete (old as Record<string, unknown>).incidentGate;
    delete (old as Record<string, unknown>).disciplineGate;
    const r = run({ activities: [old] });
    const paths = r.issues.map((i) => i.path);
    expect(paths).toContain('activities.0.reasonForLeaving');
    expect(paths).not.toContain('activities.0.incidentGate');
    expect(paths).not.toContain('activities.0.disciplineGate');
  });
  it('flags a gap in employment history', () => {
    const r = run({ activities: [{ ...job, dates: { from: '2022-01', present: true } }] });
    expect(r.status).toBe('attention');
  });
});
