import type { SectionDef } from '../schema/types';
import { address, gate, isYes, joinSummary, rangeText } from './common';

export const s13B: SectionDef = {
  id: '13B',
  title: 'Former Federal Service',
  group: 'History',
  lookback: 'Ever',
  help: {
    note: 'Federal civilian jobs you already listed in Section 13A do not go here. Military service goes in Section 15.',
  },
  fields: [
    gate(
      'hasFormerService',
      'Do you have former federal civilian employment, excluding military service, NOT indicated previously, to report?',
      { form: 'If NO, proceed to Section 13C.' },
      { width: 'full' },
    ),
    {
      kind: 'list',
      id: 'service',
      label: 'Former federal civilian employment',
      itemLabel: 'federal employment',
      showIf: isYes('hasFormerService'),
      help: {
        form: 'Complete the following if you selected "Yes" to having former federal civilian employment, excluding military service, NOT indicated previously.',
      },
      summary: (e) => joinSummary(rangeText(e.dates), String(e.agency ?? ''), String(e.positionTitle ?? '')),
      fields: [
        { kind: 'text', id: 'agency', label: 'Provide the name of the federal agency for which you are/were employed.', width: 'half' },
        { kind: 'text', id: 'positionTitle', label: 'Provide your position title.', width: 'half' },
        address('location', 'Provide the location of the agency.', {
          help: { form: '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)' },
        }),
        { kind: 'daterange', id: 'dates', label: 'Provide dates of federal civilian employment.', precision: 'month' },
      ],
    },
  ],
};
