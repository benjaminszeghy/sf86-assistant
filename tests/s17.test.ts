import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s17 } from '../src/sections/s17-marital';

const opts = { asOf: new Date(2026, 11, 11), trusted: true };
const run = (a: Record<string, unknown>, o = opts) => evaluateSection(s17, { '17': a }, o);
const fullName = { last: 'Doe', first: 'Alex', nmn: true };
const usPlace = { city: 'Austin', state: 'TX', county: 'Travis' };

describe('Section 17', () => {
  it('is not started when untouched', () => {
    expect(run({}).status).toBe('not-started');
  });

  it('is done when never married and no cohabitant', () => {
    expect(run({ status: 'never', hasCohabitant: 'no' }).status).toBe('done');
  });

  it('asks 17.1 for a current spouse and finishes when filled', () => {
    const base = { status: 'married', hasCohabitant: 'no' };
    const partial = run(base);
    expect(partial.status).toBe('in-progress');
    expect(partial.issues.some((i) => i.path === 'spouseName')).toBe(true);
    expect(partial.issues.some((i) => i.path === 'formerSpouses')).toBe(false);

    const spouse = {
      spouseName: fullName,
      spouseHasOtherNames: 'no',
      spouseDob: { value: '1990-01-02' },
      spousePob: usPlace,
      spouseCitizenship1: 'United States',
      spouseSsn: '123456789',
      spouseMarriageDate: { value: '2020-06-01' },
      spouseMarriageLocation: usPlace,
      spouseSameAddress: ['yes'],
      spouseAddressHasApo: 'no',
      spouseSamePhone: ['yes'],
      'spouseEmail:na': true,
      spouseSeparated: 'no',
    };
    expect(run({ ...base, ...spouse }).issues.map((i) => i.path)).toEqual(['hasFormerSpouse']);
    const r = run({ ...base, ...spouse, hasFormerSpouse: 'no' });
    expect(r.issues).toEqual([]);
    expect(r.status).toBe('done');
  });

  it('asks for former spouses when a married person was previously divorced', () => {
    const r = run({ status: 'married', hasFormerSpouse: 'yes', hasCohabitant: 'no' });
    expect(r.issues.some((i) => i.path === 'formerSpouses')).toBe(true);
  });

  it('asks for documentation only when the spouse was born abroad', () => {
    const r = run({ status: 'married', spousePob: { city: 'Lyon', country: 'France' } });
    expect(r.issues.some((i) => i.path === 'spouseDocType')).toBe(true);
    const sensitiveOff = run({ status: 'married', spousePob: { city: 'Lyon', country: 'France' } }, { ...opts, trusted: false });
    expect(sensitiveOff.issues.some((i) => i.path === 'spouseDocNumber')).toBe(false);
    expect(sensitiveOff.issues.some((i) => i.path === 'spouseSsn')).toBe(false);
  });

  it('opens the 17.2 list for divorced and the cohabitant list on YES', () => {
    const r = run({ status: 'divorced', hasCohabitant: 'yes' });
    expect(r.issues.map((i) => i.path)).toEqual(expect.arrayContaining(['formerSpouses', 'cohabitants']));
    expect(r.issues.some((i) => i.path === 'spouseName')).toBe(false);
  });

  it('only asks a former spouse address when the person is not deceased', () => {
    const entry = { _id: 'a', formerDeceased: 'yes', formerStatus: 'widowed' };
    const r = run({ status: 'widowed', hasCohabitant: 'no', formerSpouses: [entry] });
    expect(r.issues.some((i) => i.path.endsWith('formerLastAddress'))).toBe(false);
    expect(r.issues.some((i) => i.path.endsWith('formerRecord'))).toBe(false);
    const alive = run({ status: 'divorced', formerSpouses: [{ ...entry, formerDeceased: 'no', formerStatus: 'divorced' }] });
    expect(alive.issues.some((i) => i.path.endsWith('formerLastAddress'))).toBe(true);
    expect(alive.issues.some((i) => i.path.endsWith('formerRecord'))).toBe(true);
  });
});
