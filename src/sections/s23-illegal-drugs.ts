import type { ChoiceOption, Field, SectionDef } from '../schema/types';
import { address, gate, hasChecked, isOneOf, isYes, joinSummary, name, nameText, rangeText } from './common';
import { formatStored } from '../engine/dates';

const ADDRESS_HELP =
  '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)';

const PUBLIC_SAFETY =
  'law enforcement officer, prosecutor, or courtroom official, or while in a position directly and immediately affecting the public safety?';

const DRUG_TYPES: ChoiceOption[] = [
  { value: 'cocaine', label: 'Cocaine or crack cocaine (Such as rock, freebase, etc.)' },
  { value: 'thc', label: 'THC (Such as marijuana, weed, pot, hashish, etc.)' },
  { value: 'ketamine', label: 'Ketamine (Such as special K, jet, etc.)' },
  { value: 'narcotics', label: 'Narcotics (Such as opium, morphine, codeine, heroin, etc.)' },
  { value: 'stimulants', label: 'Stimulants (Such as amphetamines, speed, crystal meth, ecstasy, etc.)' },
  { value: 'depressants', label: 'Depressants (Such as barbiturates, methaqualone, tranquilizers, etc.)' },
  { value: 'hallucinogenic', label: 'Hallucinogenic (Such as LSD, PCP, mushrooms, etc.)' },
  { value: 'steroids', label: 'Steroids (Such as the clear, juice, etc.)' },
  { value: 'inhalants', label: 'Inhalants (Such as toluene, amyl nitrate, etc.)' },
  { value: 'other', label: 'Other (Provide explanation)' },
];

const ORDERED_BY: ChoiceOption[] = [
  { value: 'employer', label: 'An employer, military commander, or employee assistance program' },
  { value: 'medical', label: 'A medical professional' },
  { value: 'mentalHealth', label: 'A mental health professional' },
  { value: 'court', label: 'A court official / judge' },
  { value: 'none', label: 'I have not been ordered, advised, or asked to seek counseling or treatment by any of the above.' },
];

const drugLabel = (v: unknown) => {
  const vals = Array.isArray(v) ? v : v ? [v] : [];
  return vals
    .map((x) => DRUG_TYPES.find((o) => o.value === x)?.label.replace(/ \(.*$/, '') ?? '')
    .filter(Boolean)
    .join(', ');
};

const dateText = (v: unknown) => {
  const d = (v ?? {}) as { value?: string; est?: boolean };
  return d.value ? formatStored(d.value) + (d.est ? ' (est.)' : '') : '';
};

function drugType(label: string, multiple = false): Field[] {
  return [
    multiple
      ? { kind: 'checkboxes', id: 'drugType', label, options: DRUG_TYPES }
      : { kind: 'radio', id: 'drugType', label, options: DRUG_TYPES },
    {
      kind: 'text',
      id: 'drugTypeOther',
      label: 'Other (Provide explanation)',
      showIf: multiple ? hasChecked('drugType', 'other') : isOneOf('drugType', 'other'),
    },
  ];
}

/** Treatment provider block used by 23.6 (b) and 23.7. */
function treatmentProvider(): Field[] {
  return [
    ...drugType('Provide the type of drug or controlled substance for which you were treated.', true),
    name('providerName', 'Provide the name of the treatment provider.', { role: 'Drug treatment provider' }),
    address('providerAddress', 'Provide the address for this treatment provider.', {
      help: { form: `Provide the address for this treatment provider. ${ADDRESS_HELP}` },
    }),
    { kind: 'phone', id: 'providerPhone', label: 'Provide a telephone number for the treatment provider.', timeOfDay: true },
    { kind: 'daterange', id: 'dates', label: 'Provide the dates of treatment.', precision: 'month' },
    { kind: 'yesno', id: 'completed', label: 'Did you successfully complete the treatment?' },
    { kind: 'textarea', id: 'notCompletedExplanation', label: 'Provide explanation', showIf: isOneOf('completed', 'no') },
  ];
}

export const s23: SectionDef = {
  id: '23',
  title: 'Illegal Use of Drugs and Drug Activity',
  group: 'Conduct, health and finances',
  lookback: '7 years',
  help: {
    form:
      'We note, with reference to this section, that neither your truthful responses nor information derived from your responses to this section will be used as ' +
      'evidence against you in a subsequent criminal proceeding. As to this particular section, this applies whether or not you are currently employed by the Federal ' +
      'government. The following questions pertain to the illegal use of drugs or controlled substances or drug or controlled substance activity in accordance with ' +
      'Federal laws, even though permissible under state laws.',
    note:
      'Federal law is the standard here, so marijuana use counts even where your state allows it. 23.1, 23.2 and 23.5 look back 7 years; 23.3, 23.4, 23.6 and 23.7 ask about EVER.',
  },
  fields: [
    /* ---------- 23.1 ---------- */
    {
      kind: 'group',
      id: 'g23_1',
      label: '23.1 Illegal use (last 7 years)',
      fields: [
        gate(
          'has23_1',
          'In the last seven (7) years, have you illegally used any drugs or controlled substances?',
          {
            form:
              'Use of a drug or controlled substance includes injecting, snorting, inhaling, swallowing, experimenting with or otherwise consuming any drug or controlled substance.',
          },
        ),
        {
          kind: 'list',
          id: 'use23_1',
          label: 'Drugs or controlled substances used',
          itemLabel: 'drug',
          addLabel: 'Add a drug or controlled substance',
          showIf: isYes('has23_1'),
          summary: (e) => joinSummary(drugLabel(e.drugType), dateText(e.firstUse), dateText(e.lastUse)),
          fields: [
            ...drugType('Provide the type of drug or controlled substance.'),
            { kind: 'date', id: 'firstUse', label: 'Provide an estimate of the month and year of first use.', precision: 'month' },
            { kind: 'date', id: 'lastUse', label: 'Provide an estimate of the month and year of most recent use.', precision: 'month' },
            { kind: 'textarea', id: 'nature', label: 'Provide nature of use, frequency, and number of times used.' },
            { kind: 'yesno', id: 'publicSafety', label: `Was your use while you were employed as a ${PUBLIC_SAFETY}` },
            { kind: 'yesno', id: 'clearance', label: 'Was your use while possessing a security clearance?' },
            { kind: 'yesno', id: 'future', label: 'Do you intend to use this drug or controlled substance in the future?' },
            {
              kind: 'textarea',
              id: 'futureExplanation',
              label: 'Provide explanation of why you intend or do not intend to use this drug or controlled substance in the future.',
            },
          ],
        },
      ],
    },

    /* ---------- 23.2 ---------- */
    {
      kind: 'group',
      id: 'g23_2',
      label: '23.2 Drug activity (last 7 years)',
      fields: [
        gate(
          'has23_2',
          'In the last seven (7) years, have you been involved in the illegal purchase, manufacture, cultivation, trafficking, production, transfer, shipping, receiving, handling or sale of any drug or controlled substance?',
        ),
        {
          kind: 'list',
          id: 'activity23_2',
          label: 'Drug activity',
          itemLabel: 'activity',
          addLabel: 'Add an activity',
          showIf: isYes('has23_2'),
          summary: (e) => joinSummary(drugLabel(e.drugType), dateText(e.firstInvolvement), dateText(e.lastInvolvement)),
          fields: [
            ...drugType('Provide the type of drug or controlled substance.'),
            {
              kind: 'date',
              id: 'firstInvolvement',
              label: 'Provide an estimate of the month and year of first involvement.',
              precision: 'month',
            },
            {
              kind: 'date',
              id: 'lastInvolvement',
              label: 'Provide an estimate of the month and year of most recent involvement.',
              precision: 'month',
            },
            { kind: 'textarea', id: 'nature', label: 'Provide the nature and frequency of activity.' },
            { kind: 'textarea', id: 'reasons', label: 'Provide the reason(s) why you engaged in the activity.' },
            { kind: 'yesno', id: 'publicSafety', label: `Was your involvement while you were employed as a ${PUBLIC_SAFETY}` },
            { kind: 'yesno', id: 'clearance', label: 'Was your involvement while possessing a security clearance?' },
            { kind: 'yesno', id: 'future', label: 'Do you intend to engage in this activity in the future?' },
            { kind: 'textarea', id: 'futureExplanation', label: 'Provide explanation.' },
          ],
        },
      ],
    },

    /* ---------- 23.3 ---------- */
    {
      kind: 'group',
      id: 'g23_3',
      label: '23.3 While possessing a security clearance (EVER)',
      fields: [
        gate(
          'has23_3',
          'Have you EVER illegally used or otherwise been illegally involved with a drug or controlled substance while possessing a security clearance other than previously listed?',
        ),
        {
          kind: 'list',
          id: 'clearance23_3',
          label: 'Use or involvement while possessing a security clearance',
          itemLabel: 'instance',
          addLabel: 'Add an instance',
          showIf: isYes('has23_3'),
          summary: (e) => joinSummary(rangeText(e.dates), String(e.description ?? '').slice(0, 60)),
          fields: [
            { kind: 'daterange', id: 'dates', label: 'Provide the dates of involvement/use.', precision: 'month' },
            {
              kind: 'text',
              id: 'times',
              label:
                'Provide an estimate of the number of times you used and/or were involved with this drug or controlled substance while possessing a security clearance.',
            },
            { kind: 'textarea', id: 'description', label: 'Provide a description of your involvement.' },
          ],
        },
      ],
    },

    /* ---------- 23.4 ---------- */
    {
      kind: 'group',
      id: 'g23_4',
      label: '23.4 While in a law enforcement or public safety position (EVER)',
      fields: [
        gate(
          'has23_4',
          'Have you EVER illegally used or otherwise been involved with a drug or controlled substance while employed as a law enforcement officer, prosecutor, or courtroom official; or while in a position directly and immediately affecting the public safety other than previously listed?',
        ),
        {
          kind: 'list',
          id: 'publicSafety23_4',
          label: 'Use or involvement while in a public safety position',
          itemLabel: 'instance',
          addLabel: 'Add an instance',
          showIf: isYes('has23_4'),
          summary: (e) => joinSummary(rangeText(e.dates), String(e.description ?? '').slice(0, 60)),
          fields: [
            { kind: 'daterange', id: 'dates', label: 'Provide the dates of involvement/use.', precision: 'month' },
            {
              kind: 'text',
              id: 'times',
              label:
                'Provide an estimate of the number of times you used and/or were involved with this drug or controlled substance while employed in this capacity.',
            },
            {
              kind: 'textarea',
              id: 'description',
              label: 'Provide a description of the drugs or controlled substances used and your involvement.',
            },
          ],
        },
      ],
    },

    /* ---------- 23.5 ---------- */
    {
      kind: 'group',
      id: 'g23_5',
      label: '23.5 Misuse of prescription drugs (last 7 years)',
      fields: [
        gate(
          'has23_5',
          'In the last seven (7) years have you intentionally engaged in the misuse of prescription drugs, regardless of whether or not the drugs were prescribed for you or someone else?',
        ),
        {
          kind: 'list',
          id: 'misuse23_5',
          label: 'Prescription drug misuse',
          itemLabel: 'prescription drug',
          addLabel: 'Add a prescription drug',
          showIf: isYes('has23_5'),
          summary: (e) => joinSummary(String(e.drugName ?? ''), rangeText(e.dates)),
          fields: [
            { kind: 'text', id: 'drugName', label: 'Provide the name of the prescription drug that you misused.' },
            { kind: 'daterange', id: 'dates', label: 'Provide the dates of involvement in the above.', precision: 'month' },
            {
              kind: 'textarea',
              id: 'reasons',
              label: 'Provide the reason(s) for and circumstances of the misuse of the prescription drug.',
            },
            { kind: 'yesno', id: 'publicSafety', label: `Was your involvement while you were employed as a ${PUBLIC_SAFETY}` },
            { kind: 'yesno', id: 'clearance', label: 'Was your involvement while possessing a security clearance?' },
          ],
        },
      ],
    },

    /* ---------- 23.6 ---------- */
    {
      kind: 'group',
      id: 'g23_6',
      label: '23.6 Ordered, advised or asked to seek treatment (EVER)',
      fields: [
        gate(
          'has23_6',
          'Have you EVER been ordered, advised, or asked to seek counseling or treatment as a result of your illegal use of drugs or controlled substances?',
        ),
        {
          kind: 'list',
          id: 'ordered23_6',
          label: 'Times you were ordered, advised or asked to seek treatment',
          itemLabel: 'instance',
          addLabel: 'Add an instance',
          showIf: isYes('has23_6'),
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
                'Have any of the following ordered, advised, or asked you to seek counseling or treatment as a result of your illegal use of drugs or controlled substances? (Check all that apply)',
              options: ORDERED_BY,
            },
            { kind: 'textarea', id: 'orderedByExplanation', label: 'Provide explanation', showIf: hasChecked('orderedBy', 'none') },
            { kind: 'yesno', id: 'tookAction', label: 'Did you take action to receive counseling or treatment?' },
            {
              kind: 'textarea',
              id: 'noActionExplanation',
              label: 'Provide explanation.',
              help: { form: '(a) You have indicated that you did not receive treatment.' },
              showIf: isOneOf('tookAction', 'no'),
            },
            {
              kind: 'group',
              id: 'treatment',
              label: 'Treatment received',
              help: { form: '(b) You have indicated that you did receive treatment.' },
              showIf: isYes('tookAction'),
              fields: treatmentProvider(),
            },
          ],
        },
      ],
    },

    /* ---------- 23.7 ---------- */
    {
      kind: 'group',
      id: 'g23_7',
      label: '23.7 Voluntary counseling or treatment (EVER)',
      fields: [
        gate(
          'has23_7',
          'Have you EVER voluntarily sought counseling or treatment as a result of your use of a drug or controlled substance?',
        ),
        {
          kind: 'list',
          id: 'voluntary23_7',
          label: 'Voluntary counseling or treatment',
          itemLabel: 'treatment',
          addLabel: 'Add a treatment',
          showIf: isYes('has23_7'),
          summary: (e) => joinSummary(rangeText(e.dates), nameText(e.providerName), drugLabel(e.drugType)),
          fields: treatmentProvider(),
        },
      ],
    },
  ],
};
