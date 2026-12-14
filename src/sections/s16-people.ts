import type { SectionDef } from '../schema/types';
import { address, hasChecked, joinSummary, name, nameText, rangeText } from './common';

export const s16: SectionDef = {
  id: '16',
  title: 'People Who Know You Well',
  group: 'History',
  lookback: '7 years',
  help: {
    form:
      'Provide three people who know you well and who preferably live in the U.S. They should be friends, peers, colleagues, college roommates, ' +
      'associates, etc., who are collectively aware of your activities outside of your workplace, school, or neighborhood, and whose combined ' +
      'association with you covers at least the last seven (7) years. Do not list your spouse, former spouse (s), other relatives, or anyone ' +
      'listed elsewhere on this form.',
    note:
      'Exactly three people. Between them, the dates you have known them must cover the last 7 years; the timeline shows any gap. ' +
      'Do not reuse anyone you named as a verifier or supervisor elsewhere.',
  },
  coverage: [{ list: 'people', range: 'datesKnown', years: 7, label: 'Combined association' }],
  fields: [
    {
      kind: 'list',
      id: 'people',
      label: 'People who know you well',
      itemLabel: 'person',
      min: 3,
      max: 3,
      summary: (e) => joinSummary(nameText(e.name), rangeText(e.datesKnown)),
      fields: [
        name('name', 'Provide full name.', { role: 'Person who knows you well', contactFields: ['address', 'email', 'phone', 'mobile'] }),
        { kind: 'daterange', id: 'datesKnown', label: 'Provide dates known.', precision: 'month' },
        {
          kind: 'checkboxes',
          id: 'relationship',
          label: 'Provide relationship to you. (Check all that apply)',
          options: [
            { value: 'neighbor', label: 'Neighbor' },
            { value: 'friend', label: 'Friend' },
            { value: 'workAssociate', label: 'Work associate' },
            { value: 'schoolmate', label: 'Schoolmate' },
            { value: 'other', label: 'Other (Provide explanation)' },
          ],
        },
        {
          kind: 'text',
          id: 'relationshipOther',
          label: 'Explain "Other" relationship',
          showIf: hasChecked('relationship', 'other'),
        },
        { kind: 'text', id: 'rankTitle', label: 'Provide rank/title', naLabel: 'Not applicable', width: 'half' },
        address('address', 'Provide home or work address for this person.', {
          help: { form: '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)' },
        }),
        { kind: 'email', id: 'email', label: 'Provide e-mail address for this person.', naLabel: "I don't know", width: 'third' },
        { kind: 'phone', id: 'phone', label: 'Provide telephone number for this person.', timeOfDay: true, naLabel: "I don't know", width: 'third' },
        {
          kind: 'phone',
          id: 'mobile',
          label: 'Provide mobile/cell telephone number for this person.',
          timeOfDay: true,
          naLabel: "I don't know",
          width: 'third',
        },
      ],
    },
  ],
};
