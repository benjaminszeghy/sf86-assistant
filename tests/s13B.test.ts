import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s13B } from '../src/sections/s13b-former-federal';
import { addr, opts } from './_history-fixtures';

const run = (v: Record<string, unknown>) => evaluateSection(s13B, { '13B': v }, opts);

describe('Section 13B', () => {
  it('is not started when untouched', () => expect(run({}).status).toBe('not-started'));
  it('is done when the gate is NO', () => expect(run({ hasFormerService: 'no' }).status).toBe('done'));
  it('goes in-progress then done with an entry', () => {
    const e = { _id: 'a', agency: 'USDA' };
    expect(run({ hasFormerService: 'yes', service: [e] }).status).toBe('in-progress');
    const full = { ...e, positionTitle: 'Clerk', location: addr, dates: { from: '2001-01', to: '2003-01' } };
    expect(run({ hasFormerService: 'yes', service: [full] }).status).toBe('done');
  });
});
