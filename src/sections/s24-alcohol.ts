import type { ChoiceOption, Field, SectionDef } from '../schema/types';
import { address, gate, hasChecked, isOneOf, isYes, joinSummary, name, nameText, rangeText } from './common';
import { formatStored } from '../engine/dates';

const ADDRESS_HELP =
  '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)';

const ORDERED_BY: ChoiceOption[] = [
  { value: 'employer', label: 'An employer, military commander, or employee assistance program' },
  { value: 'medical', label: 'A medical professional' },
  { value: 'mentalHealth', label: 'A mental health professional' },
  { value: 'court', label: 'A court official / judge' },
  { value: 'other', label: 'Other' },
  { value: 'none', label: 'I have not been ordered, advised, or asked to seek counseling or treatment by any of the above.' },
];

const dateText = (v: unknown) => {
  const d = (v ?? {}) as { value?: string; est?: boolean };
  return d.value ? formatStored(d.value) + (d.est ? ' (est.)' : '') : '';
};

/** Counselor or treatment provider used by 24.2 (b) and 24.3. */
function provider(): Field[] {
  return [
    name('providerName', 'Provide the name of the individual counselor or treatment provider.', { role: 'Alcohol counselor or treatment provider' }),
    address('providerAddress', 'Provide the full address of the counseling/treatment provider.', {
      help: { form: `Provide the full address of the counseling/treatment provider. ${ADDRESS_HELP}` },
    }),
    { kind: 'phone', id: 'providerPhone', label: 'Provide telephone number.', timeOfDay: true },
    { kind: 'daterange', id: 'dates', label: 'Provide the dates of counseling or treatment.', precision: 'month' },
    { kind: 'yesno', id: 'completed', label: 'Did you successfully complete the treatment program?' },
    { kind: 'textarea', id: 'notCompletedExplanation', label: 'Provide explanation', showIf: isOneOf('completed', 'no') },
  ];
}

export const s24: SectionDef = {
  id: '24',
  title: 'Use of Alcohol',
  group: 'Conduct, health and finances',
  lookback: '7 years',
  help: {
    note: '24.1 looks back 7 years; 24.2, 24.3 and 24.4 ask about EVER. Each later question asks only about counseling or treatment you have not already listed.',
  },
  fields: [
    /* ---------- 24.1 ---------- */
    {
      kind: 'group',
      id: 'g24_1',
      label: '24.1 Negative impact (last 7 years)',
      fields: [
        gate(
          'has24_1',
          'In the last seven (7) years has your use of alcohol had a negative impact on your work performance, your professional or personal relationships, your finances, or resulted in intervention by law enforcement/public safety personnel?',
        ),
        {
          kind: 'list',
          id: 'impacts',
          label: 'Negative impacts',
          itemLabel: 'occurrence',
          addLabel: 'Add an occurrence',
          showIf: isYes('has24_1'),
          summary: (e) => joinSummary(dateText(e.date), String(e.impact ?? '').slice(0, 60)),
          fields: [
            { kind: 'date', id: 'date', label: 'Provide the month/year when this negative impact occurred.', precision: 'month' },
            { kind: 'textarea', id: 'impact', label: 'Provide negative impact.' },
            { kind: 'textarea', id: 'circumstances', label: 'Provide circumstances.' },
            { kind: 'daterange', id: 'dates', label: 'Provide dates of involvement or use.', precision: 'month' },
          ],
        },
      ],
    },

    /* ---------- 24.2 ---------- */
    {
      kind: 'group',
      id: 'g24_2',
      label: '24.2 Ordered, advised or asked to seek treatment (EVER)',
      fields: [
        gate(
          'has24_2',
          'Have you EVER been ordered, advised, or asked to seek counseling or treatment as a result of your use of alcohol?',
        ),
        {
          kind: 'list',
          id: 'ordered24_2',
          label: 'Times you were ordered, advised or asked to seek treatment',
          itemLabel: 'instance',
          addLabel: 'Add an instance',
          showIf: isYes('has24_2'),
          summary: (e) =>
            joinSummary(
              ((e.orderedBy as string[] | undefined) ?? [])
                .map((v) => ORDERED_BY.find((o) => o.value === v)?.label ?? '')
                .filter((l) => l && !l.startsWith('I have not'))
                .join(', '),
              e.tookAction === 'yes' ? rangeText(e.dates) : e.tookAction === 'no' ? 'No treatment' : '',
            ),
          fields: [
            {
              kind: 'checkboxes',
              id: 'orderedBy',
              label:
                'Have any of the following ordered, advised, or asked you to seek counseling or treatment as a result of your use of alcohol? (Check all that apply)',
              options: ORDERED_BY,
            },
            {
              kind: 'textarea',
              id: 'orderedByExplanation',
              label: 'Provide explanation',
              showIf: (ctx) => hasChecked('orderedBy', 'other')(ctx) || hasChecked('orderedBy', 'none')(ctx),
            },
            { kind: 'yesno', id: 'tookAction', label: 'Did you take action to receive counseling or treatment?' },
            {
              kind: 'textarea',
              id: 'noActionExplanation',
              label: 'Explain the reasons for not taking action to seek counseling or treatment.',
              help: { form: "(a) You responded 'No' to having taken action to seek counseling or treatment." },
              showIf: isOneOf('tookAction', 'no'),
            },
            {
              kind: 'group',
              id: 'treatment',
              label: 'Counseling or treatment received',
              help: { form: "(b) You responded 'Yes' to having taken action to seek counseling or treatment." },
              showIf: isYes('tookAction'),
              fields: provider(),
            },
          ],
        },
      ],
    },

    /* ---------- 24.3 ---------- */
    {
      kind: 'group',
      id: 'g24_3',
      label: '24.3 Voluntary counseling or treatment (EVER)',
      fields: [
        gate('has24_3', 'Have you EVER voluntarily sought counseling or treatment as a result of your use of alcohol?'),
        {
          kind: 'list',
          id: 'voluntary24_3',
          label: 'Voluntary counseling or treatment',
          itemLabel: 'treatment',
          addLabel: 'Add a treatment',
          showIf: isYes('has24_3'),
          summary: (e) => joinSummary(rangeText(e.dates), nameText(e.providerName)),
          fields: provider(),
        },
      ],
    },

    /* ---------- 24.4 ---------- */
    {
      kind: 'group',
      id: 'g24_4',
      label: '24.4 Other counseling or treatment (EVER)',
      fields: [
        gate(
          'has24_4',
          'Have you EVER received counseling or treatment as a result of your use of alcohol in addition to what you have already listed on this form?',
        ),
        {
          kind: 'list',
          id: 'other24_4',
          label: 'Other counseling or treatment',
          itemLabel: 'treatment',
          addLabel: 'Add a treatment',
          showIf: isYes('has24_4'),
          summary: (e) => joinSummary(rangeText(e.dates), nameText(e.providerName), String(e.agencyName ?? '')),
          fields: [
            name('providerName', 'Provide the name of individual counselor or treatment provider.', { role: 'Alcohol counselor or treatment provider' }),
            address('providerAddress', 'Provide the full address of the counseling/treatment provider.', {
              help: { form: `Provide the full address of the counseling/treatment provider. ${ADDRESS_HELP}` },
            }),
            {
              kind: 'text',
              id: 'agencyName',
              label: 'Provide the name of agency/organization where counseling/treatment was provided.',
            },
            {
              kind: 'address',
              id: 'agencyAddress',
              label: 'Provide the address of agency/organization where counseling/treatment was provided.',
              naLabel: 'Same as above',
              help: {
                form: `Provide the address of agency/organization where counseling/treatment was provided. ${ADDRESS_HELP}`,
                note: 'Check "Same as above" if it is the provider\'s address.',
              },
            },
            { kind: 'daterange', id: 'dates', label: 'Provide the dates of counseling or treatment.', precision: 'month' },
            { kind: 'yesno', id: 'completed', label: 'Did you successfully complete your counseling or treatment?' },
            {
              kind: 'textarea',
              id: 'completedExplanation',
              label: 'Explanation',
              help: { form: 'YES (Provide explanation) NO (Provide explanation)' },
              showIf: isOneOf('completed', 'yes', 'no'),
            },
          ],
        },
      ],
    },
  ],
};
