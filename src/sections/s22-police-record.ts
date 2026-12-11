import type { Field, SectionDef } from '../schema/types';
import { address, gate, isOneOf, isYes, joinSummary, placeText } from './common';
import { formatStored } from '../engine/dates';

const LOCATION_HELP =
  '(Provide City and Country if outside the United States; otherwise, provide City, County, State and Zip Code)';

const dateText = (v: unknown) => {
  const d = (v ?? {}) as { value?: string; est?: boolean };
  return d.value ? formatStored(d.value) + (d.est ? ' (est.)' : '') : '';
};

const offenseSummary = (e: Record<string, unknown>) =>
  joinSummary(dateText(e.date), String(e.description ?? '').slice(0, 60), placeText(e.location));

const INVOLVEMENT = {
  kind: 'checkboxes' as const,
  id: 'involved',
  label: 'Did this offense involve any of the following? (Check all that apply.)',
  required: false,
  help: { note: 'Leave all unchecked if none apply.' },
  options: [
    {
      value: 'domesticViolence',
      label:
        'Domestic violence or a crime of violence (such as battery or assault) against your child, dependent, cohabitant, spouse or legally recognized civil union/domestic partner, former spouse or legally recognized civil union/domestic partner, or someone with whom you share a child in common',
    },
    { value: 'firearms', label: 'Involve firearms or explosives' },
    { value: 'alcoholDrugs', label: 'Involve alcohol or drugs' },
  ],
};

/** Offense date, description, involvement and (for 22.1) where it happened. */
function offenseBasics(withLocation: boolean): Field[] {
  return [
    { kind: 'date', id: 'date', label: 'Provide the date of offense.', precision: 'month' },
    { kind: 'textarea', id: 'description', label: 'Provide a description of the specific nature of the offense.' },
    INVOLVEMENT,
    ...(withLocation
      ? [
          address('location', 'Provide the location where the offense occurred.', {
            street: false,
            county: true,
            help: { form: `Provide the location where the offense occurred. ${LOCATION_HELP}` },
          }),
        ]
      : []),
  ];
}

/** Court, charges, and the sentencing / awaiting-trial branch shared by 22.1 and 22.2. */
function courtAndSentence(): Field[] {
  return [
    { kind: 'text', id: 'court', label: 'Provide the name of the court.' },
    address('courtLocation', 'Provide the location of the court.', {
      street: false,
      county: true,
      help: { form: `Provide the location of the court. ${LOCATION_HELP}` },
    }),
    {
      kind: 'list',
      id: 'charges',
      label: 'Charges and outcomes',
      itemLabel: 'charge',
      addLabel: 'Add a charge',
      help: {
        form:
          'Provide all the charges brought against you for this offense, and the outcome of each charged offense (such as found guilty, found not-guilty, charge ' +
          'dropped or "nolle pros," etc). If you were found guilty of or pleaded guilty to a lesser offense, list separately both the original charge and the lesser offense.',
      },
      summary: (e) => joinSummary(String(e.level ?? ''), String(e.charge ?? ''), String(e.outcome ?? ''), dateText(e.date)),
      fields: [
        {
          kind: 'radio',
          id: 'level',
          label: 'Felony/misdemeanor',
          options: [
            { value: 'Felony', label: 'Felony' },
            { value: 'Misdemeanor', label: 'Misdemeanor' },
          ],
        },
        { kind: 'text', id: 'charge', label: 'Charge' },
        { kind: 'text', id: 'outcome', label: 'Outcome' },
        { kind: 'date', id: 'date', label: 'Date', precision: 'month' },
      ],
    },
    { kind: 'yesno', id: 'sentenced', label: 'Were you sentenced as a result of this offense?' },
    {
      kind: 'group',
      id: 'sentence',
      label: 'Sentence',
      showIf: isYes('sentenced'),
      fields: [
        { kind: 'textarea', id: 'sentenceDescription', label: 'Provide a description of the sentence.' },
        { kind: 'yesno', id: 'over1Year', label: 'Were you sentenced to imprisonment for a term exceeding 1 year?' },
        { kind: 'yesno', id: 'incarcerated1Year', label: 'Were you incarcerated as a result of that sentence for not less than 1 year?' },
        {
          kind: 'daterange',
          id: 'incarcerationDates',
          label: 'If the conviction resulted in imprisonment, provide the dates that you actually were incarcerated.',
          precision: 'month',
          naLabel: 'Not Applicable',
        },
        {
          kind: 'daterange',
          id: 'probationDates',
          label: 'If conviction resulted in probation or parole, provide the dates of probation or parole.',
          precision: 'month',
          naLabel: 'Not Applicable',
        },
      ],
    },
    {
      kind: 'yesno',
      id: 'awaitingTrial',
      label: 'Are you currently on trial, awaiting a trial, or awaiting sentencing on criminal charges for this offense?',
      showIf: isOneOf('sentenced', 'no'),
    },
    { kind: 'textarea', id: 'awaitingExplanation', label: 'Provide explanation.', showIf: isOneOf('sentenced', 'no') },
  ];
}

export const s22: SectionDef = {
  id: '22',
  title: 'Police Record',
  group: 'Conduct, health and finances',
  lookback: '7 years',
  help: {
    form:
      'For this section report information regardless of whether the record in your case has been sealed, expunged, or otherwise stricken from the court record, or ' +
      'the charge was dismissed. You need not report convictions under the Federal Controlled Substances Act for which the court issued an expungement order ' +
      'under the authority of 21 U.S.C. 844 or 18 U.S.C. 3607. Be sure to include all incidents whether occurring in the U.S. or abroad.',
    note:
      'Sealed, expunged or dismissed records still count here, and so do incidents abroad. 22.1 covers the last 7 years; 22.2 covers your whole life but only for the events it lists, other than offenses already given in 22.1.',
  },
  fields: [
    /* ---------- 22.1 ---------- */
    {
      kind: 'group',
      id: 'g22_1',
      label: '22.1 Police record (last 7 years)',
      fields: [
        {
          kind: 'info',
          id: 'list22_1',
          label:
            'In the last 7 years, any of: a summons, citation or ticket to appear in court in a criminal proceeding (not traffic fines under $300 without alcohol or drugs); an arrest; a charge, conviction or sentence in any court; probation or parole. Or: you are currently on trial or awaiting trial on criminal charges.',
        },
        gate('has22_1', "Have any of the following happened? (If 'Yes' you will be asked to provide details for each offense that pertains to the actions that are identified below.)", {
          form:
            '- In the last seven (7) years have you been issued a summons, citation, or ticket to appear in court in a criminal proceeding against you? ' +
            '(Do not check if all the citations involved traffic infractions where the fine was less than $300 and did not include alcohol or drugs)\n' +
            '- In the last seven (7) years have you been arrested by any police officer, sheriff, marshal or any other type of law enforcement official?\n' +
            '- In the last seven (7) years have you been charged with, convicted of, or sentenced for a crime in any court? (Include all qualifying charges, ' +
            'convictions or sentences in any Federal, state, local, military, or non-U.S. court, even if previously listed on this form).\n' +
            '- In the last seven (7) years have you been or are you currently on probation or parole?\n' +
            '- Are you currently on trial or awaiting a trial on criminal charges?',
          note: 'Answer YES if any one of the five events applies. Traffic tickets only count if the fine was $300 or more, or alcohol or drugs were involved.',
        }),
        {
          kind: 'list',
          id: 'offenses22_1',
          label: 'Offenses',
          itemLabel: 'offense',
          addLabel: 'Add an offense',
          showIf: isYes('has22_1'),
          summary: offenseSummary,
          fields: [
            ...offenseBasics(true),
            {
              kind: 'yesno',
              id: 'arrested',
              label:
                'Were you arrested, summoned, cited, or did you receive a ticket to appear as a result of this offense by any police officer, sheriff, marshal or any other type of law enforcement official?',
            },
            {
              kind: 'text',
              id: 'agency',
              label: 'Provide the name of the law enforcement agency that arrested/cited/summoned you.',
              showIf: isYes('arrested'),
            },
            address('agencyLocation', 'Provide the location of the law enforcement agency.', {
              street: false,
              county: true,
              showIf: isYes('arrested'),
              help: { form: `Provide the location of the law enforcement agency. ${LOCATION_HELP}` },
            }),
            {
              kind: 'yesno',
              id: 'charged',
              label:
                'As a result of this offense were you charged, convicted, currently awaiting trial, and/or ordered to appear in court in a criminal proceeding against you?',
            },
            { kind: 'textarea', id: 'notChargedExplanation', label: 'Provide explanation', showIf: isOneOf('charged', 'no') },
            {
              kind: 'group',
              id: 'courtCase',
              label: 'Court proceeding',
              showIf: isYes('charged'),
              fields: courtAndSentence(),
            },
          ],
        },
      ],
    },

    /* ---------- 22.2 ---------- */
    {
      kind: 'group',
      id: 'g22_2',
      label: '22.2 Other offenses (EVER)',
      fields: [
        {
          kind: 'info',
          id: 'list22_2',
          label:
            'Any of, EVER: a U.S. conviction with a sentence over 1 year and at least 1 year served; any felony charge (civilian or UCMJ); a conviction involving domestic violence or a crime of violence against a family or household member; a charge involving firearms or explosives; a charge involving alcohol or drugs.',
        },
        gate('has22_2', 'Other than those offenses already listed, have you EVER had the following happen to you?', {
          form:
            '- Have you EVER been convicted in any court of the United States of a crime, sentenced to imprisonment for a term exceeding 1 year for ' +
            'that crime, and incarcerated as a result of that sentence for not less than 1 year? (Include all qualifying convictions in Federal, state, ' +
            'local, or military court, even if previously listed on this form)\n' +
            '- Have you EVER been charged with any felony offense? (Include those under the Uniform Code of Military Justice and non-military/ ' +
            'civilian felony offenses)\n' +
            '- Have you EVER been convicted of an offense involving domestic violence or a crime of violence (such as battery or assault) against your ' +
            'child, dependent, cohabitant, spouse or legally recognized civil union/domestic partner, former spouse or legally recognized civil union/ ' +
            'domestic partner, or someone with whom you share a child in common?\n' +
            '- Have you EVER been charged with an offense involving firearms or explosives?\n' +
            '- Have you EVER been charged with an offense involving alcohol or drugs?',
          note: 'No time limit applies here. Do not repeat offenses you already listed in 22.1.',
        }),
        {
          kind: 'list',
          id: 'offenses22_2',
          label: 'Offenses',
          itemLabel: 'offense',
          addLabel: 'Add an offense',
          showIf: isYes('has22_2'),
          summary: offenseSummary,
          fields: [...offenseBasics(false), ...courtAndSentence()],
        },
      ],
    },

    /* ---------- 22.3 ---------- */
    {
      kind: 'group',
      id: 'g22_3',
      label: '22.3 Protective or restraining orders',
      fields: [
        gate('has22_3', 'Is there currently a domestic violence protective order or restraining order issued against you?'),
        {
          kind: 'list',
          id: 'orders22_3',
          label: 'Protective or restraining orders',
          itemLabel: 'order',
          addLabel: 'Add an order',
          showIf: isYes('has22_3'),
          summary: (e) => joinSummary(dateText(e.date), String(e.court ?? ''), placeText(e.courtLocation)),
          fields: [
            { kind: 'date', id: 'date', label: 'Provide the date the order was issued.', precision: 'month' },
            { kind: 'text', id: 'court', label: 'Provide the name of the court or agency that issued the order.' },
            address('courtLocation', 'Provide the location of the court or agency that issued the order.', {
              street: false,
              help: {
                form:
                  'Provide the location of the court or agency that issued the order: (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)',
              },
            }),
            { kind: 'textarea', id: 'explanation', label: 'Provide explanation.' },
          ],
        },
      ],
    },
  ],
};
