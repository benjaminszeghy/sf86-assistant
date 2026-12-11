import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s07 } from '../src/sections/s07-contact-info';
import { opts } from './helpers-identity';

describe('Section 7', () => {
  it('untouched is not started', () => expect(evaluateSection(s07, {}, opts).status).toBe('not-started'));
  it('needs at least one phone', () => {
    expect(evaluateSection(s07, { '7': { homeEmail: 'jane@example.com' } }, opts).status).toBe('in-progress');
    const r = evaluateSection(s07, { '7': { mobilePhone: { number: '5125550100', time: 'both' } } }, opts);
    expect(r.status).toBe('done');
  });
  it('flags a malformed email', () => {
    const r = evaluateSection(s07, { '7': { homeEmail: 'nope', mobilePhone: { number: '5125550100' } } }, opts);
    expect(r.status).toBe('attention');
  });
});
