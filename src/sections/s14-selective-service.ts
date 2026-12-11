import type { SectionDef } from '../schema/types';
import { gate, isOneOf, isYes } from './common';

export const s14: SectionDef = {
  id: '14',
  title: 'Selective Service Record',
  group: 'History',
  help: {
    note: 'Only men born after December 31, 1959 answer the registration question.',
  },
  fields: [
    gate('bornMaleAfter1959', 'Were you born a male after December 31, 1959?', { form: 'If NO, proceed to Section 15.' }, { width: 'full' }),
    {
      kind: 'radio',
      id: 'registered',
      label: 'Have you registered with the Selective Service System (SSS)?',
      showIf: isYes('bornMaleAfter1959'),
      options: [
        { value: 'yes', label: 'Yes' },
        { value: 'no', label: 'No' },
        { value: 'unknown', label: "I don't know" },
      ],
    },
    {
      kind: 'text',
      id: 'registrationNumber',
      label: 'Provide registration number:',
      sensitive: true,
      showIf: (ctx) => isYes('bornMaleAfter1959')(ctx) && isOneOf('registered', 'yes')(ctx),
      help: {
        form:
          'The Selective Service website, www.sss.gov, can help provide the registration number for persons who have registered. ' +
          'Note: Selective Service Number is not your Social Security Number.',
        note: 'You can look up your number with your name, date of birth and SSN on sss.gov.',
      },
    },
    {
      kind: 'textarea',
      id: 'explanation',
      label: 'Provide explanation:',
      showIf: (ctx) => isYes('bornMaleAfter1959')(ctx) && isOneOf('registered', 'no', 'unknown')(ctx),
    },
  ],
};
