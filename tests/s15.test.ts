import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s15 } from '../src/sections/s15-military';
import { opts } from './_history-fixtures';

const run = (v: Record<string, unknown>) => evaluateSection(s15, { '15': v }, opts);
const allNo = { servedUS: 'no', disciplined: 'no', foreignService: 'no' };

describe('Section 15', () => {
  it('is not started when untouched', () => expect(run({}).status).toBe('not-started'));
  it('is done when every gate is NO', () => expect(run(allNo).status).toBe('done'));
  it('goes in-progress then done with a U.S. service entry', () => {
    const e = { _id: 's', branch: 'armyGuard', status: 'activeDuty', rank: 'enlisted', serviceNumber: '123', dates: { from: '2010-01', to: '2014-01' } };
    const partial = run({ ...allNo, servedUS: 'yes', service: [e] });
    expect(partial.status).toBe('in-progress');
    expect(partial.issues.map((i) => i.path)).toEqual(['service.0.guardState', 'service.0.discharged']);
    const full = { ...e, guardState: 'CO', discharged: 'yes', dischargeType: 'general', dischargeDate: { value: '2014-01' }, dischargeReason: 'Medical' };
    expect(run({ ...allNo, servedUS: 'yes', service: [full] }).status).toBe('done');
  });
  it('asks for contacts on foreign service only when contact is maintained', () => {
    const f = {
      _id: 'f',
      organization: 'militia',
      orgName: 'Org',
      country: 'Canada',
      dates: { from: '2000-01', to: '2001-01' },
      highestRank: 'Member',
      division: 'HQ',
      circumstances: 'x',
      reasonLeft: 'y',
      maintainsContact: 'no',
    };
    expect(run({ ...allNo, foreignService: 'yes', foreign: [f] }).status).toBe('done');
    expect(run({ ...allNo, foreignService: 'yes', foreign: [{ ...f, maintainsContact: 'yes' }] }).status).toBe('in-progress');
  });
});
