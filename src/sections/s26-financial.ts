import type { ChoiceOption, Field, SectionDef } from '../schema/types';
import { address, followingList, gate, isOneOf, isYes, joinSummary, name, rangeText } from './common';
import { dateText, formAddress, money, moneyText, optionLabel } from './s25-29-kit';

const CHAPTERS: ChoiceOption[] = [
  { value: 'ch7', label: 'Chapter 7' },
  { value: 'ch11', label: 'Chapter 11' },
  { value: 'ch12', label: 'Chapter 12' },
  { value: 'ch13', label: 'Chapter 13' },
];

const FILE_PAY: ChoiceOption[] = [
  { value: 'file', label: 'File' },
  { value: 'pay', label: 'Pay' },
  { value: 'both', label: 'Both' },
];

const ISSUES_266: ChoiceOption[] = [
  { value: 'support', label: 'In the last seven (7) years, you have been delinquent on alimony or child support payments.' },
  {
    value: 'judgment',
    label:
      'In the last seven (7) years, you had a judgment entered against you. (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).',
  },
  {
    value: 'lien',
    label:
      'In the last seven (7) years, you had a lien placed against your property for failing to pay taxes or other debts. (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).',
  },
  {
    value: 'federal',
    label:
      'You are currently delinquent on any Federal debt. (Include financial obligations for which you are the sole debtor, as well as those for which you are a cosigner or guarantor).',
  },
];

const ISSUES_267: ChoiceOption[] = [
  {
    value: 'repossessed',
    label:
      'In the last seven (7) years, you had any possessions or property voluntarily or involuntarily repossessed or foreclosed? (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).',
  },
  {
    value: 'defaulted',
    label:
      'In the last seven (7) years, you defaulted on any type of loan? (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).',
  },
  {
    value: 'collection',
    label:
      'In the last seven (7) years, you had bills or debts turned over to a collection agency? (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).',
  },
  {
    value: 'chargedOff',
    label:
      'In the last seven (7) years, you had any account or credit card suspended, charged off, or cancelled for failing to pay as agreed? (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).',
  },
  { value: 'evicted', label: 'In the last seven (7) years, you were evicted for non-payment?' },
  { value: 'garnished', label: 'In the last seven (7) years, you had wages, benefits, or assets garnished or attached for any reason?' },
  {
    value: 'over120',
    label:
      'In the last seven (7) years, you were over 120 days delinquent on any debt not previously entered? (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).',
  },
  {
    value: 'currentOver120',
    label:
      'You are currently over 120 days delinquent on any debt? (Include financial obligations for which you are the sole debtor, as well as those for which you are a cosigner or guarantor).',
  },
];

const ACTIONS_LABEL =
  'Provide a description of any action(s) you have taken to satisfy this debt (such as withholdings, frequency and amount of payments, etc.). If you have not taken any action(s), provide explanation.';

/** Fields shared by every 26.6 and 26.7 debt entry. */
function debtFields(options: ChoiceOption[], withCourt: boolean): Field[] {
  return [
    {
      kind: 'checkboxes',
      id: 'types',
      label: 'Did/does this financial issue include any of the following? (Check all that apply)',
      options,
      width: 'full',
    },
    {
      kind: 'text',
      id: 'owedTo',
      label: 'Provide the name of agency/organization/individual to which debt is/was owed',
      width: 'full',
    },
    {
      kind: 'text',
      id: 'property',
      label: 'Identify/describe the type of property involved (if any)',
      required: false,
      width: 'full',
    },
    ...money('amount', 'Provide the amount (in U.S. dollars) of the financial issue'),
    {
      kind: 'text',
      id: 'accounts',
      label: 'Provide the associated loan/account number(s) involved',
      sensitive: true,
      width: 'full',
      help: { note: 'Account numbers are treated as sensitive: editable and saved only when "Trust this browser" is on.' },
    },
    { kind: 'textarea', id: 'reason', label: 'Provide the reason(s) for the financial issue' },
    { kind: 'textarea', id: 'status', label: 'Provide the current status of the financial issue' },
    {
      kind: 'date',
      id: 'began',
      label: 'Provide the date the financial issue began (Month/Year)',
      precision: 'month',
      width: 'half',
    },
    {
      kind: 'date',
      id: 'resolved',
      label: 'Provide date the financial issue was resolved (Month/Year)',
      precision: 'month',
      naLabel: 'Not Resolved',
      width: 'half',
    },
    ...(withCourt
      ? ([
          {
            kind: 'text',
            id: 'courtName',
            label: 'Provide the name of the court involved',
            required: false,
            width: 'full',
            help: { note: 'Give the court if one was involved, for example for a judgment, lien or support order.' },
          },
          { ...formAddress('courtAddress', 'Provide the address of the court involved'), required: false },
        ] as Field[])
      : []),
    { kind: 'textarea', id: 'actions', label: ACTIONS_LABEL },
  ];
}

const debtSummary = (opts: ChoiceOption[]) => (e: Record<string, unknown>) => {
  const types = Array.isArray(e.types) ? (e.types as string[]) : [];
  const first = types.length ? optionLabel(opts, types[0]).replace(/^In the last seven \(7\) years, |^You are /, '').split(/[.?(]/)[0] : '';
  return joinSummary(e.owedTo as string, moneyText(e.amount), first);
};

export const s26: SectionDef = {
  id: '26',
  title: 'Financial Record',
  group: 'Conduct, health and finances',
  lookback: '7 years',
  help: {
    note: 'Seven questions about bankruptcy, gambling, taxes, employer-issued cards, credit counseling and delinquent debts. Most look back 7 years; gambling problems are EVER. A credit report is pulled as part of the investigation, so it helps to check your own report before filling this in.',
  },
  fields: [
    /* ---------- 26.1 Bankruptcy ---------- */
    gate('bankruptcy', '26.1 In the last seven (7) years have you filed a petition under any chapter of the bankruptcy code?'),
    {
      kind: 'list',
      id: 'bankruptcies',
      label: 'Bankruptcies',
      itemLabel: 'bankruptcy',
      addLabel: 'Add a bankruptcy',
      showIf: isYes('bankruptcy'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to in the last seven (7) years having filed a petition under any chapter of the bankruptcy code.",
      },
      summary: (e) => joinSummary(optionLabel(CHAPTERS, e.chapter), dateText(e.filed), moneyText(e.amount)),
      fields: [
        { kind: 'radio', id: 'chapter', label: 'Select the applicable bankruptcy petition type', options: CHAPTERS, width: 'full' },
        { kind: 'text', id: 'docket', label: 'Provide the bankruptcy court docket/account number', width: 'half' },
        { kind: 'date', id: 'filed', label: 'Provide the date bankruptcy was filed (Month/Year)', precision: 'month', width: 'half' },
        {
          kind: 'date',
          id: 'discharged',
          label: 'Provide the date of bankruptcy discharge (Month/Year)',
          precision: 'month',
          naLabel: 'Not Applicable',
          width: 'half',
        },
        ...money('amount', 'Provide the total amount (in U.S. dollars) involved in the bankruptcy'),
        name('recordedUnder', 'Provide the name debt is recorded under', { person: 'self' }),
        { kind: 'text', id: 'courtName', label: 'Provide the name of the court involved', width: 'full' },
        formAddress('courtAddress', 'Provide the address of the court involved'),
        {
          kind: 'group',
          id: 'trustee',
          label: 'If Chapter 13 previously selected',
          showIf: isOneOf('chapter', 'ch13'),
          help: { note: 'Chapter 13 bankruptcies have a trustee who manages the repayment plan.' },
          fields: [
            name('trusteeName', 'Provide the name of the trustee for this bankruptcy', { role: 'Bankruptcy trustee' }),
            formAddress('trusteeAddress', 'Provide the address of the trustee for this bankruptcy'),
          ],
        },
        { kind: 'yesno', id: 'allDischarged', label: 'Were you discharged of all debts claimed in the bankruptcy?' },
        {
          kind: 'textarea',
          id: 'allDischargedExplain',
          label: 'Provide explanation',
          showIf: isOneOf('allDischarged', 'yes', 'no'),
          help: { form: 'YES (Provide explanation) NO (Provide explanation)', note: 'The form asks for an explanation whichever way you answer.' },
        },
      ],
    },

    /* ---------- 26.2 Gambling ---------- */
    gate('gambling', '26.2 Have you EVER experienced financial problems due to gambling?'),
    {
      kind: 'list',
      id: 'gamblingProblems',
      label: 'Financial problems due to gambling',
      itemLabel: 'gambling problem',
      addLabel: 'Add a period of gambling-related financial problems',
      showIf: isYes('gambling'),
      help: { form: "Complete the following if you responded 'Yes' to having EVER experienced financial problems due to gambling." },
      summary: (e) => joinSummary(rangeText(e.dates), moneyText(e.losses)),
      fields: [
        {
          kind: 'daterange',
          id: 'dates',
          label: 'Provide the date range of your financial problems due to gambling',
          precision: 'month',
        },
        ...money('losses', 'Provide an estimate of the amount (in U.S. dollars) of gambling losses incurred'),
        { kind: 'textarea', id: 'description', label: 'Provide a description of your financial problems due to gambling' },
        {
          kind: 'textarea',
          id: 'actions',
          label:
            'If you have taken any action(s) to rectify your financial problems due to gambling, provide a description of your actions. If you have not taken any action(s), provide explanation.',
        },
      ],
    },

    /* ---------- 26.3 Taxes ---------- */
    gate(
      'taxes',
      '26.3 In the last seven (7) years have you failed to file or pay Federal, state, or other taxes when required by law or ordinance?',
      { note: 'Count each tax year and each agency separately. A late filing with an approved extension is not a failure to file.' },
    ),
    {
      kind: 'list',
      id: 'taxIssues',
      label: 'Failures to file or pay taxes',
      itemLabel: 'tax issue',
      addLabel: 'Add a tax year',
      showIf: isYes('taxes'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to having failed to file or pay Federal, state, or other taxes when required by law or ordinance.",
      },
      summary: (e) => joinSummary(e.year as string, e.agency as string, optionLabel(FILE_PAY, e.failedTo), moneyText(e.amount)),
      fields: [
        { kind: 'radio', id: 'failedTo', label: 'Did you fail to file, pay as required, or both?', options: FILE_PAY, width: 'half' },
        {
          kind: 'number',
          id: 'year',
          label: 'Provide the year you failed to file or pay your Federal, state, or other taxes',
          width: 'half',
          allowEst: true,
        },
        {
          kind: 'text',
          id: 'agency',
          label: 'Provide the Federal, state, or other agency to which you failed to file or pay taxes',
          width: 'full',
        },
        {
          kind: 'text',
          id: 'taxType',
          label: 'Provide the type of taxes you failed to file or pay (such as property, income, sales, etc.)',
          width: 'full',
        },
        { kind: 'textarea', id: 'reason', label: 'Provide the reason(s) for your failure to file or pay required taxes' },
        ...money('amount', 'Provide the amount (in U.S. dollars) of the taxes'),
        {
          kind: 'date',
          id: 'satisfied',
          label: 'Provide date satisfied (Month/Year)',
          precision: 'month',
          naLabel: 'Not Applicable',
          width: 'half',
        },
        {
          kind: 'textarea',
          id: 'actions',
          label:
            'Provide a description of any action(s) you have taken to satisfy this debt (such as withholdings, frequency and amount of payments, etc.). If you have not taken any action(s) provide explanation.',
        },
      ],
    },

    /* ---------- 26.4 Employer travel/credit card ---------- */
    gate(
      'cardMisuse',
      '26.4 In the last seven (7) years have you been counseled, warned, or disciplined for violating the terms of agreement for a travel or credit card provided by your employer?',
    ),
    {
      kind: 'list',
      id: 'cardViolations',
      label: 'Employer travel or credit card violations',
      itemLabel: 'violation',
      addLabel: 'Add a card violation',
      showIf: isYes('cardMisuse'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to having been counseled, warned, or disciplined for violating the terms of agreement for a travel or credit card provided by your employer.",
      },
      summary: (e) => joinSummary(dateText(e.date), e.agencyName as string, moneyText(e.amount)),
      fields: [
        { kind: 'text', id: 'agencyName', label: 'Provide the name of the agency or company', width: 'full' },
        formAddress('agencyAddress', 'Provide the address of the agency or company'),
        {
          kind: 'date',
          id: 'date',
          label: 'Provide the date of your counseling, warning, or disciplinary action (Month/Year)',
          precision: 'month',
          width: 'half',
        },
        ...money('amount', 'Provide the amount (in U.S. dollars) of violation'),
        { kind: 'textarea', id: 'reason', label: 'Provide the reason(s) for the counseling, warning, or disciplinary action' },
        {
          kind: 'textarea',
          id: 'actions',
          label:
            'Provide a description of any action(s) you have taken to rectify this situation. If you have not taken any action(s) provide explanation.',
        },
      ],
    },

    /* ---------- 26.5 Credit counseling ---------- */
    gate(
      'counseling',
      '26.5 Are you currently utilizing, or seeking assistance from, a credit counseling service or other similar resource to resolve your financial difficulties?',
      { note: 'Using credit counseling is generally seen as a responsible step. Answer YES only if you are using or seeking it now.' },
    ),
    {
      kind: 'list',
      id: 'counselors',
      label: 'Credit counseling services',
      itemLabel: 'counseling service',
      addLabel: 'Add a counseling service',
      showIf: isYes('counseling'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to being currently utilizing, or seeking assistance from, a credit counseling service or other similar resource to resolve your financial difficulties.",
      },
      summary: (e) => joinSummary(e.orgName as string),
      fields: [
        { kind: 'text', id: 'orgName', label: 'Provide the name of the credit counseling organization or resource', width: 'full' },
        {
          kind: 'phone',
          id: 'orgPhone',
          label: 'Provide the telephone number of the credit counseling organization',
          timeOfDay: true,
        },
        address('orgLocation', 'Provide the location of the credit counseling organization', { street: false, zip: false }),
        {
          kind: 'textarea',
          id: 'actions',
          label:
            'As a result of this counseling, provide a description of any action(s) you have taken to resolve your financial difficulties. If you have not taken any action(s), provide explanation.',
        },
      ],
    },

    /* ---------- 26.6 Support, judgments, liens, Federal debt ---------- */
    followingList('list26_6', ISSUES_266.map((o) => o.label)),
    gate(
      'delinquent',
      '26.6 Other than previously listed, have any of the following happened to you?',
      {
        form:
          'Other than previously listed, have any of the following happened to you? (You will be asked to provide details about each financial obligation that pertains to the items identified below)\n' +
          '- In the last seven (7) years, you have been delinquent on alimony or child support payments.\n' +
          '- In the last seven (7) years, you had a judgment entered against you. (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).\n' +
          '- In the last seven (7) years, you had a lien placed against your property for failing to pay taxes or other debts. (Include financial obligations for which you were the sole debtor, as well as those for which you were a cosigner or guarantor).\n' +
          '- You are currently delinquent on any Federal debt. (Include financial obligations for which you are the sole debtor, as well as those for which you are a cosigner or guarantor).',
        note: 'Delinquent alimony or child support, judgments and liens in the last 7 years, and any Federal debt (such as student loans or taxes) you are behind on now. Open the info icon for the full list.',
      },
    ),
    {
      kind: 'list',
      id: 'delinquencies',
      label: 'Financial obligations',
      itemLabel: 'financial obligation',
      addLabel: 'Add a financial obligation',
      showIf: isYes('delinquent'),
      help: {
        form: "Complete the following if you answered 'Yes' to having experienced one or more of the previously stated financial issues.",
        note: 'Add one entry per debt or obligation.',
      },
      summary: debtSummary(ISSUES_266),
      fields: debtFields(ISSUES_266, true),
    },

    /* ---------- 26.7 Repossession, default, collections, etc. ---------- */
    followingList('list26_7', ISSUES_267.map((o) => o.label)),
    gate(
      'otherDebts',
      '26.7 Other than previously listed, have any of the following happened?',
      {
        form:
          'Other than previously listed, have any of the following happened?\n' +
          ISSUES_267.map((o) => `- ${o.label}`).join('\n'),
        note: 'Repossessions, foreclosures, loan defaults, collections, charged-off or cancelled accounts, evictions, garnishments and debts over 120 days late. Open the info icon for the full list.',
      },
    ),
    {
      kind: 'list',
      id: 'otherDelinquencies',
      label: 'Financial obligations',
      itemLabel: 'financial obligation',
      addLabel: 'Add a financial obligation',
      showIf: isYes('otherDebts'),
      help: {
        form: "Complete the following if you answered 'Yes' to having experienced one or more of the previously stated financial issues.",
        note: 'Add one entry per debt. Debts already listed in 26.6 do not need to be repeated here.',
      },
      summary: debtSummary(ISSUES_267),
      fields: debtFields(ISSUES_267, false),
    },
  ],
};

