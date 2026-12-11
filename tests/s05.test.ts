import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s05 } from '../src/sections/s05-other-names';
import { opts } from './helpers-identity';

describe('Section 5', () => {
  it('untouched is not started', () => expect(evaluateSection(s05, {}, opts).status).toBe('not-started'));
  it('NO is done', () => expect(evaluateSection(s05, { '5': { hasOtherNames: 'no' } }, opts).status).toBe('done'));
  it('YES needs an entry, then done when filled', () => {
    expect(evaluateSection(s05, { '5': { hasOtherNames: 'yes' } }, opts).status).toBe('in-progress');
    const entry = { _id: 'a', name: { last: 'Smith', first: 'Jane', nmn: true }, dates: { from: '2000-01', to: '2010-06' } };
    expect(evaluateSection(s05, { '5': { hasOtherNames: 'yes', otherNames: [entry] } }, opts).status).toBe('in-progress');
    const done = { ...entry, maiden: 'yes', reason: 'Marriage' };
    expect(evaluateSection(s05, { '5': { hasOtherNames: 'yes', otherNames: [done] } }, opts).status).toBe('done');
  });
});
