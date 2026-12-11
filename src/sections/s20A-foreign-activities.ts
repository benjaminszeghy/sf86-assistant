import type { Field, SectionDef } from '../schema/types';
import { address, gate, isOneOf, isYes, joinSummary, name, nameText, placeText } from './common';
import { FOREIGN_NATIONAL, coOwners, countryPair, dateText, hasDate, money, whoChecklist } from './s20-kit';

const Q1 =
  'Have you, your spouse or legally recognized civil union/domestic partner, cohabitant, or dependent children EVER had any ' +
  'foreign financial interests (such as stocks, property, investments, bank accounts, ownership of corporate entities, corporate ' +
  'interests or exchange traded funds (ETFs) held in specific geographical or economic sectors) in which you or they have direct ' +
  'control or direct ownership? (Exclude financial interests in companies or diversified mutual funds or diversified ETFs that are ' +
  'publicly traded on a U.S. exchange.)';
const Q2 =
  'Have you, your spouse or legally recognized civil union/domestic partner, cohabitant, or dependent children EVER had any foreign ' +
  'financial interests that someone controlled on your behalf?';
const Q3 =
  'Have you, your spouse or legally recognized civil union/domestic partner, cohabitant, or dependent children EVER owned, or do you ' +
  'anticipate owning, or plan to purchase real estate in a foreign country?';
const Q4 =
  'As a U.S. citizen, have you, your spouse or legally recognized civil union/domestic partner, cohabitant, or dependent children ' +
  'received in the last seven (7) years, or are eligible to receive in the future, any educational, medical, retirement, social ' +
  'welfare, or other such benefit from a foreign country?';
const Q5 = 'Have you EVER provided financial support for any foreign national?';

const OBLIGATED =
  'As a result of this benefit are you, your spouse or legally recognized civil union/domestic partner, your cohabitant, or dependant ' +
  'children obligated in any way to this foreign country?';

const typeLabel = (v: unknown) => (typeof v === 'string' ? v : '');

/** Fields 20A.1 and 20A.2 share: type, how acquired, dates, values, disposal. */
function interestCore(prefix: '' | 'controlled'): Field[] {
  const relinquishedLabel =
    prefix === ''
      ? 'Provide the date control or ownership was relinquished. (Month/Day/Year)'
      : 'Provide the date interest was sold, lost, or otherwise disposed of. (Month/Day/Year)';
  return [
    whoChecklist(),
    { kind: 'text', id: 'type', label: 'Provide the type of financial interest.', width: 'half' },
    {
      kind: 'textarea',
      id: 'howAcquired',
      label:
        prefix === ''
          ? 'Provide how the financial interest was acquired (such as purchase, gift, etc.).'
          : 'Provide details regarding how the financial interest was acquired (such as purchase, gift, etc.).',
    },
    {
      kind: 'date',
      id: 'acquired',
      label: 'Provide the date acquired. (Month/Day/Year)',
      precision: 'day',
    },
    ...money('cost', 'Provide the cost (in U.S. dollars) at time of acquisition.'),
    ...money(
      'value',
      'Provide the current value (in U.S. dollars) or the value at the time control or ownership was sold, lost or otherwise disposed of.',
    ),
    {
      kind: 'date',
      id: 'relinquished',
      label: relinquishedLabel,
      precision: 'day',
      naLabel: 'Not applicable',
      help: { note: 'Check "Not applicable" if you or your family still hold this interest.' },
    },
    {
      kind: 'textarea',
      id: 'disposedExplanation',
      label: 'Provide explanation of how interest control or ownership was sold, lost or otherwise disposed of.',
      showIf: hasDate('relinquished'),
    },
  ];
}

export const s20A: SectionDef = {
  id: '20A',
  title: 'Foreign Activities',
  group: 'Foreign activities',
  lookback: 'Ever',
  help: {
    note:
      'Five yes/no questions about foreign money and property held by you, your spouse or partner, cohabitant or dependent children. ' +
      'Each YES opens its own list. Ordinary U.S.-listed stocks, mutual funds and diversified ETFs do not count.',
  },
  fields: [
    /* ---------- 20A.1 ---------- */
    gate('hasInterests', '20A.1 Foreign financial interests with direct control or ownership (EVER)', {
      form: Q1,
      note: 'Think foreign bank accounts, shares in a foreign company you directly own, foreign property investments, or sector/country-specific funds.',
    }),
    {
      kind: 'list',
      id: 'interests',
      label: 'Foreign financial interests',
      itemLabel: 'financial interest',
      addLabel: 'Add a financial interest',
      showIf: isYes('hasInterests'),
      summary: (e) => joinSummary(typeLabel(e.type), dateText(e.acquired)),
      fields: [
        ...interestCore(''),
        ...coOwners('hasCoOwners', 'Are there any co-owners of this foreign financial interest?', 'Provide the nature of your relationship with the co-owner.'),
      ],
    },

    /* ---------- 20A.2 ---------- */
    gate('hasControlled', '20A.2 Foreign financial interests someone controlled on your behalf (EVER)', {
      form: Q2,
      note: 'For example a relative or financial manager abroad who holds or manages an account or investment for you.',
    }),
    {
      kind: 'list',
      id: 'controlled',
      label: 'Foreign financial interests controlled on your behalf',
      itemLabel: 'financial interest',
      addLabel: 'Add a financial interest',
      showIf: isYes('hasControlled'),
      summary: (e) => joinSummary(typeLabel(e.type), nameText(e.controller)),
      fields: [
        ...interestCore('controlled'),
        name('controller', 'Provide the name of the individual who controls this financial interest on your behalf.', { noSuffix: true }),
        { kind: 'text', id: 'controllerRelationship', label: "Provide this individual's relationship to you.", width: 'full' },
        ...coOwners(
          'hasCoOwners',
          'Are there any co-owners of this foreign financial interest controlled on your behalf?',
          'Provide your relationship with the co-owner.',
        ),
      ],
    },

    /* ---------- 20A.3 ---------- */
    gate('hasRealEstate', '20A.3 Real estate in a foreign country (EVER, or planned)', {
      form: Q3,
      note: 'Includes property you own now, owned in the past, or plan to buy.',
    }),
    {
      kind: 'list',
      id: 'realEstate',
      label: 'Foreign real estate',
      itemLabel: 'property',
      addLabel: 'Add a property',
      showIf: isYes('hasRealEstate'),
      summary: (e) => joinSummary(typeLabel(e.type), placeText(e.location)),
      fields: [
        whoChecklist(),
        { kind: 'text', id: 'type', label: 'Provide the type of real estate property (such as home, business, etc.).', width: 'half' },
        address('location', 'Provide the location/address of property.', { zip: false }),
        {
          kind: 'date',
          id: 'purchased',
          label: 'Provide the date of purchase or to be acquired. (Month/Day/Year)',
          precision: 'day',
        },
        {
          kind: 'date',
          id: 'sold',
          label: 'Provide the date sold, if applicable. (Month/Day/Year)',
          precision: 'day',
          naLabel: 'Not applicable',
        },
        {
          kind: 'textarea',
          id: 'howAcquired',
          label: 'Provide how the foreign real estate was or is to be acquired (such as purchase, gift, etc.).',
        },
        ...money('cost', 'Provide the cost (in U.S. dollars) when sold or expected at time of acquisition.'),
        ...coOwners('hasCoOwners', 'Are/were/will there any co-owners of this foreign real estate?', 'Provide the nature of your relationship with the co-owner.'),
      ],
    },

    /* ---------- 20A.4 ---------- */
    gate('hasBenefits', '20A.4 Foreign benefits (last 7 years, or eligible in the future)', {
      form: Q4,
      note: 'Examples: a foreign pension, national health coverage, a scholarship or tuition benefit, or social welfare payments.',
    }),
    {
      kind: 'list',
      id: 'benefits',
      label: 'Foreign benefits',
      itemLabel: 'benefit',
      addLabel: 'Add a benefit',
      showIf: isYes('hasBenefits'),
      summary: (e) =>
        joinSummary(
          typeLabel(e.benefitType),
          typeLabel(e.onetimeCountry ?? e.futureCountry ?? e.continuingCountry),
        ),
      fields: [
        whoChecklist(),
        {
          kind: 'radio',
          id: 'frequencyKind',
          label: 'Is this a one-time, future, continuing or other benefit?',
          options: [
            { value: 'onetime', label: 'Onetime benefit (Complete (a))' },
            { value: 'future', label: 'Future benefit (Complete (b))' },
            { value: 'continuing', label: 'Continuing benefit (Complete (c))' },
            { value: 'other', label: 'Other (Complete (c))' },
          ],
        },
        {
          kind: 'textarea',
          id: 'frequencyKindOther',
          label: 'Provide explanation',
          showIf: isOneOf('frequencyKind', 'other'),
        },
        {
          kind: 'radio',
          id: 'benefitType',
          label: 'Provide the type of benefit.',
          options: [
            { value: 'Educational', label: 'Educational' },
            { value: 'Medical', label: 'Medical' },
            { value: 'Retirement', label: 'Retirement' },
            { value: 'Social welfare', label: 'Social Welfare' },
            { value: 'Other', label: 'Other such benefit' },
          ],
        },
        { kind: 'textarea', id: 'benefitTypeOther', label: 'Provide explanation', showIf: isOneOf('benefitType', 'Other') },
        {
          kind: 'group',
          id: 'onetime',
          label: '(a) One-time benefit',
          showIf: isOneOf('frequencyKind', 'onetime'),
          help: {
            form:
              'If you have indicated that you, your spouse or legally recognized civil union/domestic partner, cohabitant, or dependent children received a onetime benefit from a foreign country:',
          },
          fields: [
            { kind: 'country', id: 'onetimeCountry', label: 'Provide the name of the country providing the benefit.', width: 'half' },
            { kind: 'date', id: 'onetimeReceived', label: 'Provide the date the benefit was received. (Month/Day/Year)', precision: 'day' },
            ...money('onetimeValue', 'Provide the total value (in U.S. dollars) of the benefit received.'),
            { kind: 'textarea', id: 'onetimeReason', label: 'Provide the reason this benefit was received.' },
            { kind: 'yesno', id: 'onetimeObligated', label: OBLIGATED, width: 'full' },
            { kind: 'textarea', id: 'onetimeObligatedExplain', label: 'If yes, provide explanation.', showIf: isYes('onetimeObligated') },
          ],
        },
        {
          kind: 'group',
          id: 'future',
          label: '(b) Future benefit',
          showIf: isOneOf('frequencyKind', 'future'),
          help: {
            form:
              'If you have indicated that you, your spouse or legally recognized civil union/domestic partner, cohabitant, or dependent children expect to receive a benefit from a foreign country:',
          },
          fields: [
            { kind: 'country', id: 'futureCountry', label: 'Provide the name of the country providing this benefit.', width: 'half' },
            { kind: 'date', id: 'futureBegin', label: 'Provide the date the benefit will begin. (Month/Day/Year)', precision: 'day' },
            ...frequency('futureFrequency', 'Provide the frequency the benefit will be received.'),
            ...money('futureValue', 'Provide the value (in U.S. dollars) of the benefit to be received.'),
            { kind: 'textarea', id: 'futureReason', label: 'Provide the reason this benefit will be received.' },
            { kind: 'yesno', id: 'futureObligated', label: OBLIGATED, width: 'full' },
            { kind: 'textarea', id: 'futureObligatedExplain', label: 'If yes, provide explanation.', showIf: isYes('futureObligated') },
          ],
        },
        {
          kind: 'group',
          id: 'continuing',
          label: '(c) Continuing or other benefit',
          showIf: isOneOf('frequencyKind', 'continuing', 'other'),
          help: {
            form:
              'If have indicated that you, your spouse or legally recognized civil union/domestic partner, cohabitant, or dependent children receive a continuing or other benefit from a foreign country:',
          },
          fields: [
            { kind: 'country', id: 'continuingCountry', label: 'Provide the name of the country providing this benefit.', width: 'half' },
            { kind: 'date', id: 'continuingBegan', label: 'Provide the date the benefit began. (Month/Day/Year)', precision: 'day' },
            {
              kind: 'date',
              id: 'continuingEnd',
              label: 'Provide the date the benefit is expected to end. (Month/Day/Year)',
              precision: 'day',
            },
            ...frequency('continuingFrequency', 'Provide the frequency that this benefit is received.'),
            ...money('continuingValue', 'Provide the total value (in U.S. dollars) of benefit.'),
            { kind: 'textarea', id: 'continuingReason', label: 'Provide the reason this benefit is being received.' },
            { kind: 'yesno', id: 'continuingObligated', label: OBLIGATED, width: 'full' },
            {
              kind: 'textarea',
              id: 'continuingObligatedExplain',
              label: 'If yes, provide explanation.',
              showIf: isYes('continuingObligated'),
            },
          ],
        },
      ],
    },

    /* ---------- 20A.5 ---------- */
    gate('hasSupport', '20A.5 Financial support for any foreign national (EVER)', {
      form: `${Q5}\n\n${FOREIGN_NATIONAL}`,
      note: 'For example, money you send to relatives or friends abroad who are not U.S. citizens or nationals.',
    }),
    {
      kind: 'list',
      id: 'supported',
      label: 'Foreign nationals you support or have supported',
      itemLabel: 'foreign national',
      addLabel: 'Add a foreign national',
      showIf: isYes('hasSupport'),
      summary: (e) => joinSummary(nameText(e.name), typeLabel(e.relationship)),
      fields: [
        name('name', 'Provide the name of the foreign national you support or have supported financially.'),
        address('address', 'Provide the address of the foreign national listed above.', {
          help: {
            form: '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)',
          },
        }),
        { kind: 'text', id: 'relationship', label: 'Provide the nature of your relationship with the foreign national listed above.', width: 'full' },
        ...money('amount', 'Provide the amount (in U.S. dollars) of all financial support provided.'),
        { kind: 'text', id: 'frequency', label: 'Provide the frequency of your support.', width: 'half' },
        ...countryPair('citizenship', 'Country of citizenship'),
      ],
    },
  ],
};

function frequency(id: string, label: string): Field[] {
  return [
    {
      kind: 'radio',
      id,
      label,
      options: [
        { value: 'annually', label: 'Annually' },
        { value: 'quarterly', label: 'Quarterly' },
        { value: 'monthly', label: 'Monthly' },
        { value: 'weekly', label: 'Weekly' },
        { value: 'other', label: 'Other (Provide explanation)' },
      ],
    },
    { kind: 'text', id: `${id}Other`, label: 'Provide explanation', showIf: isOneOf(id, 'other') },
  ];
}
