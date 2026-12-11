import { describe, expect, it } from 'vitest';
import { evaluateSection } from '../src/engine/completion';
import { s13C } from '../src/sections/s13c-employment-record';
import { opts } from './_history-fixtures';

const run = (v: Record<string, unknown>) => evaluateSection(s13C, { '13C': v }, opts);

describe('Section 13C', () => {
  it('is not started when untouched', () => expect(run({}).status).toBe('not-started'));
  it('is done when the answer is NO', () => expect(run({ hasUnlistedIncident: 'no' }).status).toBe('done'));
  it('is done when YES (the entry goes in 13A)', () => expect(run({ hasUnlistedIncident: 'yes' }).status).toBe('done'));
});
