import type { SectionDef } from '../schema/types';
import { gate, isYes, joinSummary } from './common';
import { dateText, formAddress } from './s25-29-kit';

export const s28: SectionDef = {
  id: '28',
  title: 'Involvement in Non-Criminal Court Actions',
  group: 'Conduct, health and finances',
  lookback: '10 years',
  help: {
    note: 'Civil lawsuits you were a party to (as plaintiff or defendant) in the last 10 years that are not already listed elsewhere, such as bankruptcy, divorce or debt judgments covered in Sections 17 and 26.',
  },
  fields: [
    gate(
      'civilActions',
      'In the last ten (10) years, have you been a party to any public record civil court action not listed elsewhere on this form?',
    ),
    {
      kind: 'list',
      id: 'actions',
      label: 'Civil court actions',
      itemLabel: 'court action',
      addLabel: 'Add a court action',
      showIf: isYes('civilActions'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to having been a party to any public record civil court action(s) not listed elsewhere on this form in the last ten (10) years.",
      },
      summary: (e) => joinSummary(dateText(e.date), e.courtName as string),
      fields: [
        { kind: 'date', id: 'date', label: 'Provide the date of the civil action (Month/Year)', precision: 'month', width: 'half' },
        { kind: 'text', id: 'courtName', label: 'Provide the court name', width: 'half' },
        formAddress('courtAddress', 'Provide the address of the court'),
        { kind: 'textarea', id: 'nature', label: 'Provide details of the nature of the action' },
        { kind: 'textarea', id: 'results', label: 'Provide a description of the results of the action' },
        { kind: 'textarea', id: 'parties', label: 'Provide the name(s) of the principal parties involved in the court action' },
      ],
    },
  ],
};
