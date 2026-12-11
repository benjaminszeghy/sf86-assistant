import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s08 } from '../src/sections/s08-us-passport';
import { day, fullName, opts } from './helpers-identity';

describe('Section 8', () => {
  it('untouched is not started', () => expect(evaluateSection(s08, {}, opts).status).toBe('not-started'));
  it('NO is done', () => expect(evaluateSection(s08, { '8': { hasPassport: 'no' } }, opts).status).toBe('done'));
  it('YES path', () => {
    expect(evaluateSection(s08, { '8': { hasPassport: 'yes' } }, opts).status).toBe('in-progress');
    const v = {
      hasPassport: 'yes',
      passportNumber: '123456789',
      issueDate: day('2020-01-02'),
      expirationDate: day('2030-01-01'),
      passportName: fullName,
    };
    expect(evaluateSection(s08, { '8': v }, opts).status).toBe('done');
  });
  it('does not count the passport number when the browser is not trusted', () => {
    const v = { hasPassport: 'yes', issueDate: day('2020-01-02'), expirationDate: day('2030-01-01'), passportName: fullName };
    expect(evaluateSection(s08, { '8': v }, { ...opts, trusted: false }).status).toBe('done');
  });
});
