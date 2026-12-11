import type { Field, SectionDef } from '../schema/types';
import { gate, isYes, joinSummary, placeText } from './common';
import { dateText, formAddress } from './s25-29-kit';

const incident: Field[] = [
  { kind: 'date', id: 'date', label: 'Provide the date of the incident (Month/Year)', precision: 'month', width: 'half' },
  formAddress('location', 'Provide the location where the incident took place'),
  { kind: 'textarea', id: 'nature', label: 'Provide a description of the nature of the incident or offense' },
  {
    kind: 'textarea',
    id: 'action',
    label: 'Provide a description of the action (administrative, criminal or other) taken as a result of this incident',
  },
];

const summary = (e: Record<string, unknown>) => joinSummary(dateText(e.date), placeText(e.location));

export const s27: SectionDef = {
  id: '27',
  title: 'Use of Information Technology Systems',
  group: 'Conduct, health and finances',
  lookback: '7 years',
  help: {
    form:
      'We note, with reference to this section, that neither your truthful responses nor information derived from your responses to this section will be used as ' +
      'evidence against you in a subsequent criminal proceeding. As to this particular section, this applies whether or not you are currently employed by the Federal ' +
      'government. The following questions ask about your use of information technology systems. Information technology systems include all related computer ' +
      'hardware, software, firmware, and data used for the communication, transmission, processing, manipulation, storage or protection of information.',
    note: 'Three 7-year questions about unauthorized access to, tampering with, or unapproved hardware/software on computer systems. Truthful answers here cannot be used as evidence against you in a later criminal case.',
  },
  fields: [
    gate(
      'illegalAccess',
      '27.1 In the last seven (7) years have you illegally or without proper authorization accessed or attempted to access any information technology system?',
    ),
    {
      kind: 'list',
      id: 'accessIncidents',
      label: 'Unauthorized access incidents',
      itemLabel: 'incident',
      addLabel: 'Add an incident',
      showIf: isYes('illegalAccess'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to having in the last seven (7) years illegally or without proper authorization entered or attempted to enter into any information technology system.",
      },
      summary,
      fields: incident,
    },
    gate(
      'illegalModification',
      '27.2 In the last seven (7) years have you illegally or without authorization, modified, destroyed, manipulated, or denied others access to information residing on an information technology system or attempted any of the above?',
    ),
    {
      kind: 'list',
      id: 'modificationIncidents',
      label: 'Unauthorized modification incidents',
      itemLabel: 'incident',
      addLabel: 'Add an incident',
      showIf: isYes('illegalModification'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to having in the last seven (7) years illegally or without authorization, modified, destroyed, manipulated, or denied others access to information residing on an information technology system or attempted any of the above.",
      },
      summary,
      fields: incident,
    },
    gate(
      'unauthorizedMedia',
      '27.3 In the last seven (7) years have you introduced, removed, or used hardware, software, or media in connection with any information technology system without authorization, when specifically prohibited by rules, procedures, guidelines, or regulations or attempted any of the above?',
      { note: 'For example, plugging a personal USB drive into a work system where the rules forbid it.' },
    ),
    {
      kind: 'list',
      id: 'mediaIncidents',
      label: 'Unauthorized hardware, software or media incidents',
      itemLabel: 'incident',
      addLabel: 'Add an incident',
      showIf: isYes('unauthorizedMedia'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to having in the last seven (7) years introduced, removed, or used hardware, software, or media in connection with any information technology system without authorization, when specifically prohibited by rules, procedures, guidelines, or regulations or attempted any of the above.",
      },
      summary,
      fields: incident,
    },
  ],
};
