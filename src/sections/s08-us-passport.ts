import type { SectionDef } from '../schema/types';
import { gate, isYes, name } from './common';

const has = isYes('hasPassport');

export const s08: SectionDef = {
  id: '8',
  title: 'U.S. Passport Information',
  group: 'Identity',
  help: {
    form: 'Provide the following information for the most recent U.S. passport you currently possess.',
    note: 'Only a U.S. passport goes here, current or expired. Passports from other countries go in Section 10.',
  },
  fields: [
    gate('hasPassport', 'Do you possess a U.S. passport (current or expired)?'),
    {
      kind: 'text',
      id: 'passportNumber',
      label: 'Passport number',
      sensitive: true,
      showIf: has,
      help: { form: 'The following link will provide U.S. State Department passport help. http://travel.state.gov/passport' },
    },
    { kind: 'date', id: 'issueDate', label: 'Issue date', precision: 'day', showIf: has, width: 'half' },
    { kind: 'date', id: 'expirationDate', label: 'Expiration date', precision: 'day', showIf: has, width: 'half' },
    name('passportName', 'Provide the name in which passport was first issued.', { showIf: has, person: 'self' }),
  ],
};
