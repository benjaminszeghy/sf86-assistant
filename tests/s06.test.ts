import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s06 } from '../src/sections/s06-identifying-info';
import { opts } from './helpers-identity';

describe('Section 6', () => {
  it('untouched is not started', () => expect(evaluateSection(s06, {}, opts).status).toBe('not-started'));
  it('partial then done', () => {
    expect(evaluateSection(s06, { '6': { heightFeet: '5' } }, opts).status).toBe('in-progress');
    const all = { heightFeet: '5', heightInches: '9', weight: '160', hair: 'Brown', eyes: 'Hazel', sex: 'female' };
    expect(evaluateSection(s06, { '6': all }, opts).status).toBe('done');
  });
});
