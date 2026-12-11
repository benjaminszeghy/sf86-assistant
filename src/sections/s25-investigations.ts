import type { Field, SectionDef } from '../schema/types';
import { gate, isOneOf, isYes, joinSummary } from './common';
import { dateText as monthText, optionLabel as label } from './s25-29-kit';

const AGENCIES = [
  { value: 'dod', label: 'U.S. Department of Defense' },
  { value: 'state', label: 'U.S. Department of State' },
  { value: 'opm', label: 'U.S. Office of Personnel Management' },
  { value: 'fbi', label: 'Federal Bureau of Investigation' },
  { value: 'treasury', label: 'U.S. Department of Treasury' },
  { value: 'dhs', label: 'U.S. Department of Homeland Security' },
  { value: 'foreign', label: 'Foreign government' },
  { value: 'unknown', label: "I don't know" },
  { value: 'other', label: 'Other (Provide explanation)' },
];

const LEVELS = [
  { value: 'none', label: 'None' },
  { value: 'confidential', label: 'Confidential' },
  { value: 'secret', label: 'Secret' },
  { value: 'topSecret', label: 'Top Secret' },
  { value: 'sci', label: 'Sensitive Compartmented Information (SCI)' },
  { value: 'q', label: 'Q' },
  { value: 'l', label: 'L' },
  { value: 'unknown', label: "I don't know" },
  { value: 'other', label: 'Other (Provide explanation)' },
  { value: 'foreign', label: 'Issued by foreign country' },
];

const investigation: Field[] = [
  {
    kind: 'radio',
    id: 'agency',
    label: 'Provide the investigating agency',
    options: AGENCIES,
    width: 'full',
  },
  {
    kind: 'text',
    id: 'agencyBureau',
    label: 'Provide name of bureau',
    showIf: isOneOf('agency', 'treasury', 'dhs'),
  },
  {
    kind: 'country',
    id: 'agencyForeignGov',
    label: 'Provide name of government',
    showIf: isOneOf('agency', 'foreign'),
  },
  {
    kind: 'textarea',
    id: 'agencyOther',
    label: 'Provide explanation',
    showIf: isOneOf('agency', 'other'),
  },
  {
    kind: 'text',
    id: 'issuingAgency',
    label: 'Provide the name of agency that issued the clearance eligibility/access if different from the investigating agency',
    required: false,
    width: 'full',
  },
  {
    kind: 'date',
    id: 'completed',
    label: 'Date the investigation was completed (Month/Year)',
    precision: 'month',
    naLabel: "I don't know",
    width: 'half',
  },
  {
    kind: 'date',
    id: 'granted',
    label: 'Provide the date clearance eligibility/access was granted (Month/Year)',
    precision: 'month',
    naLabel: "I don't know",
    width: 'half',
  },
  {
    kind: 'radio',
    id: 'level',
    label: 'Provide the level of clearance eligibility/access granted',
    options: LEVELS,
    width: 'full',
  },
  { kind: 'textarea', id: 'levelOther', label: 'Provide explanation', showIf: isOneOf('level', 'other') },
  {
    kind: 'country',
    id: 'levelForeignCountry',
    label: 'Issued by foreign country (Provide name of government)',
    showIf: isOneOf('level', 'foreign'),
  },
];

export const s25: SectionDef = {
  id: '25',
  title: 'Investigations and Clearance Record',
  group: 'Conduct, health and finances',
  lookback: 'Ever',
  help: {
    note: 'Three EVER questions: past background investigations or clearances, clearances denied, suspended or revoked, and debarment from government employment. Answer NO to any that do not apply.',
  },
  fields: [
    gate(
      'investigated',
      '25.1 Has the U.S. Government (or a foreign government) EVER investigated your background and/or granted you a security clearance eligibility/access?',
      {
        note: 'Include investigations for federal jobs, military service or contractor positions, even if no clearance was granted. If you do not know the details, the form lets you answer "I don\'t know" for the agency, dates and level.',
      },
    ),
    {
      kind: 'list',
      id: 'investigations',
      label: 'Investigations and clearances',
      itemLabel: 'investigation',
      addLabel: 'Add an investigation or clearance',
      showIf: isYes('investigated'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to the U.S. Government (or a foreign government) having investigated your background and/or having granted you a security clearance eligibility/access.",
      },
      summary: (e) =>
        joinSummary(
          label(AGENCIES, e.agency),
          label(LEVELS, e.level),
          monthText(e.granted) && `granted ${monthText(e.granted)}`,
        ),
      fields: investigation,
    },
    gate(
      'denied',
      '25.2 Have you EVER had a security clearance eligibility/access authorization denied, suspended, or revoked?',
      {
        form:
          'Have you EVER had a security clearance eligibility/access authorization denied, suspended, or revoked? ' +
          '(Note: An administrative downgrade or administrative termination of a security clearance is not a revocation.)',
        note: 'A routine downgrade or termination when you change jobs does not count as a revocation.',
      },
    ),
    {
      kind: 'list',
      id: 'denials',
      label: 'Denials, suspensions and revocations',
      itemLabel: 'action',
      addLabel: 'Add a denial, suspension or revocation',
      showIf: isYes('denied'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to having EVER had a security clearance eligibility/access authorization denied, suspended, or revoked.",
      },
      summary: (e) => joinSummary(monthText(e.date), e.agency as string),
      fields: [
        {
          kind: 'date',
          id: 'date',
          label: 'Provide the date security clearance eligibility/access authorization was denied, suspended or revoked (Month/Year)',
          precision: 'month',
          width: 'half',
        },
        { kind: 'text', id: 'agency', label: 'Provide the name of the agency that took the action', width: 'half' },
        {
          kind: 'textarea',
          id: 'explanation',
          label: 'Provide an explanation of the circumstances of the denial, suspension or revocation action',
        },
      ],
    },
    gate('debarred', '25.3 Have you EVER been debarred from government employment?'),
    {
      kind: 'list',
      id: 'debarments',
      label: 'Debarments',
      itemLabel: 'debarment',
      addLabel: 'Add a debarment',
      showIf: isYes('debarred'),
      help: {
        form: "Complete the following if you responded 'Yes' to having EVER been debarred from government employment.",
      },
      summary: (e) => joinSummary(monthText(e.date), e.agency as string),
      fields: [
        { kind: 'text', id: 'agency', label: 'Provide the name of the government agency taking debarment action', width: 'half' },
        { kind: 'date', id: 'date', label: 'Provide the date the debarment occurred (Month/Year)', precision: 'month', width: 'half' },
        { kind: 'textarea', id: 'explanation', label: 'Provide an explanation of the circumstances of the debarment' },
      ],
    },
  ],
};
