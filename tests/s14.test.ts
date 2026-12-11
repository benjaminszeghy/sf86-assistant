import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s14 } from '../src/sections/s14-selective-service';
import { opts } from './_history-fixtures';

const run = (v: Record<string, unknown>, trusted = true) => evaluateSection(s14, { '14': v }, { ...opts, trusted });

describe('Section 14', () => {
  it('is not started when untouched', () => expect(run({}).status).toBe('not-started'));
  it('is done when NO', () => expect(run({ bornMaleAfter1959: 'no' }).status).toBe('done'));
  it('goes in-progress then done on the YES path', () => {
    expect(run({ bornMaleAfter1959: 'yes' }).status).toBe('in-progress');
    expect(run({ bornMaleAfter1959: 'yes', registered: 'yes' }).status).toBe('in-progress');
    expect(run({ bornMaleAfter1959: 'yes', registered: 'yes', registrationNumber: '1234567890' }).status).toBe('done');
    expect(run({ bornMaleAfter1959: 'yes', registered: 'unknown', explanation: 'Unsure' }).status).toBe('done');
  });
  it('does not require the registration number in an untrusted browser', () => {
    expect(run({ bornMaleAfter1959: 'yes', registered: 'yes' }, false).status).toBe('done');
  });
});
