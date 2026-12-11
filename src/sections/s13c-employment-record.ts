import type { SectionDef } from '../schema/types';
import { gate, isYes } from './common';

export const s13C: SectionDef = {
  id: '13C',
  title: 'Employment Record',
  group: 'History',
  lookback: '7 years',
  fields: [
    gate(
      'hasUnlistedIncident',
      'Have any of the following happened to you in the last seven (7) years at employment activities that you have not previously listed?',
      {
        form:
          'Have any of the following happened to you in the last seven (7) years at employment activities that you have not previously listed?\n' +
          '- Fired from a job?\n' +
          '- Quit a job after being told you would be fired?\n' +
          '- Have you left a job by mutual agreement following charges or allegations of misconduct?\n' +
          '- Left a job by mutual agreement following notice of unsatisfactory performance?\n' +
          '- Received a written warning, been officially reprimanded, suspended, or disciplined for misconduct in the workplace, such as violation of a security policy?',
        note: 'This catches jobs not already in Section 13A, such as ones before the 10-year window. Answering YES means adding that job to 13A.',
      },
      { width: 'full' },
    ),
    {
      kind: 'info',
      id: 'addTo13A',
      label: 'If YES, you will be required to add an additional employment in Section 13A.',
      tone: 'warning',
      showIf: isYes('hasUnlistedIncident'),
    },
  ],
};
