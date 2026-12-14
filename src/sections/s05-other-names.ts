import type { SectionDef } from '../schema/types';
import { gate, isYes, joinSummary, name, nameText, rangeText } from './common';

export const s05: SectionDef = {
  id: '5',
  title: 'Other Names Used',
  group: 'Identity',
  lookback: 'Ever',
  help: {
    form:
      'Provide your other name(s) used and the period of time you used it/them [for example: your maiden name, name(s) by a former marriage, ' +
      'former name(s), alias(es), or nickname(es)]. If you have only initials in your name(s), provide them and indicate "Initial only." ' +
      'If you do not have a middle name (s), indicate "No Middle Name" (NMN). If you are a "Jr.," "Sr.," etc. enter this under Suffix.',
    note: 'Include every name you have gone by, at any age: maiden name, names from a former marriage, legal name changes, aliases and nicknames.',
  },
  fields: [
    gate('hasOtherNames', 'Have you used any other names?'),
    {
      kind: 'list',
      id: 'otherNames',
      label: 'Other names used',
      itemLabel: 'other name',
      addLabel: 'Add a name',
      showIf: isYes('hasOtherNames'),
      help: { form: "Complete the following if you have responded 'Yes' to having used other names." },
      summary: (e) => joinSummary(nameText(e.name), rangeText(e.dates), e.maiden === 'yes' ? 'Maiden name' : ''),
      fields: [
        name('name', 'Other name', { person: 'self' }),
        { kind: 'daterange', id: 'dates', label: 'Period used', precision: 'month', help: { form: 'From (Month/Year) To (Month/Year)' } },
        { kind: 'yesno', id: 'maiden', label: 'Maiden name?' },
        { kind: 'textarea', id: 'reason', label: 'Provide the reason(s) why the name changed' },
      ],
    },
  ],
};
