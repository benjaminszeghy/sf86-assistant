import type { Condition, DateRangeValue, Field, SectionDef } from '../schema/types';
import {
  address,
  apoPair,
  followingList,
  hasChecked,
  isForeign,
  isOneOf,
  isYes,
  joinSummary,
  name,
  placeText,
  rangeText,
  withinLastYears,
} from './common';

const ACTIVITIES = [
  { value: 'military', label: 'Active military duty station' },
  { value: 'guard', label: 'National Guard/Reserve' },
  { value: 'usphs', label: 'USPHS Commissioned Corps' },
  { value: 'federal', label: 'Other Federal employment' },
  { value: 'state', label: 'State Government (Non-Federal employment)' },
  { value: 'contractor', label: 'Federal Contractor' },
  { value: 'nongov', label: 'Non-government employment (excluding self-employment)' },
  { value: 'self', label: 'Self-employment' },
  { value: 'unemployment', label: 'Unemployment' },
  { value: 'other', label: 'Other' },
];

const MILITARY = ['military', 'guard', 'usphs'];
const CIVIL = ['federal', 'state', 'contractor', 'nongov', 'other'];

/** 13A.1 */
const isMilitary = isOneOf('activity', ...MILITARY);
/** 13A.2 */
const isCivil = isOneOf('activity', ...CIVIL);
/** 13A.3 */
const isSelf = isOneOf('activity', 'self');
/** 13A.4 */
const isUnemployed = isOneOf('activity', 'unemployment');
/** 13A.5 and 13A.6 apply to every type except unemployment. */
const isEmployed = isOneOf('activity', ...MILITARY, ...CIVIL, 'self');

/** Reason for leaving is asked for activities that have ended. */
const hasEnded: Condition = (ctx) => !(ctx.scope.dates as DateRangeValue | undefined)?.present;
/** 13A.5's incident question and 13A.6 cover only the last seven years. */
const inLast7 = withinLastYears('dates', 7);

const APO_HELP =
  'If you have indicated an APO/FPO address, complete (a). If you have indicated an address outside of the United States, complete (b). ' +
  'Provide physical location data with street address, base, post, embassy, unit, and country location or home port/fleet headquarter. ' +
  '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code for ports in the United States.)';

const ADDRESS_HELP = '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)';

function verifier(prefix: string, nameLabel: string, apoQuestion: string, role: string): Field[] {
  return [
    name(`${prefix}Name`, nameLabel, { noSuffix: true, role, contactFields: [`${prefix}Address`, `${prefix}Phone`] }),
    address(`${prefix}Address`, 'Provide the address of this verifier.', { help: { form: ADDRESS_HELP } }),
    { kind: 'phone', id: `${prefix}Phone`, label: 'Provide the telephone number for this person.', timeOfDay: true },
    ...apoPair(`${prefix}Address`, apoQuestion, { showIf: isForeign(`${prefix}Address`) }),
  ];
}

const INCIDENTS = [
  { value: 'fired', label: 'Fired' },
  { value: 'quit', label: 'Quit after being told you would be fired' },
  { value: 'misconduct', label: 'Left by mutual agreement following charges or allegations of misconduct' },
  { value: 'performance', label: 'Left by mutual agreement following notice of unsatisfactory performance' },
];

function incident(value: string, reasonLabel: string, dateLabel: string): Field[] {
  const show = hasChecked('incidentTypes', value);
  return [
    { kind: 'textarea', id: `${value}Reason`, label: reasonLabel, showIf: show },
    { kind: 'date', id: `${value}Date`, label: dateLabel, precision: 'month', showIf: show, width: 'half' },
  ];
}

const activityLabel = (v: unknown) => ACTIVITIES.find((a) => a.value === v)?.label;

export const s13A: SectionDef = {
  id: '13A',
  title: 'Employment Activities',
  group: 'History',
  lookback: '10 years',
  help: {
    form:
      'List all of your employment activities, including unemployment and self-employment, beginning with the present and working back 10 years. ' +
      'The entire period must be accounted for without breaks. If the employment activity was military duty, list separate employment activity ' +
      'periods to show each change of military duty station. Provide separate entries for employment activities with the same employer but having ' +
      'different physical addresses. Do not list employment before your 18th birthday unless to provide a minimum of 2 years employment history.',
    note:
      'Start with what you do now and work backward. Periods without a job count too: add them as "Unemployment". The timeline turns red ' +
      'wherever a month is not covered. Each military duty station is its own entry.',
  },
  coverage: [
    {
      list: 'activities',
      range: 'dates',
      years: 10,
      from18: { minYears: 2 },
      label: 'Employment history',
      nested: [{ list: 'additionalPeriods', range: 'periodDates' }],
    },
  ],
  fields: [
    {
      kind: 'list',
      id: 'activities',
      label: 'Employment activities',
      itemLabel: 'employment activity',
      addLabel: 'Add an employment activity',
      summary: (e) =>
        joinSummary(
          rangeText(e.dates),
          activityLabel(e.activity),
          String(e.employerName ?? e.businessName ?? e.dutyStation ?? ''),
          placeText(e.employerAddress ?? e.businessAddress ?? e.dutyAddress),
        ),
      fields: [
        {
          kind: 'radio',
          id: 'activity',
          label: 'Select your employment activity:',
          options: ACTIVITIES,
          help: {
            form:
              'Active military duty station, National Guard/Reserve, USPHS Commissioned Corps: complete 13A.1, 13A.5 and 13A.6. ' +
              'Other Federal employment, State Government (Non-Federal employment), Federal Contractor, Non-government employment ' +
              '(excluding self-employment), Other (provide explanation): complete 13A.2, 13A.5 and 13A.6. ' +
              'Self-employment: complete 13A.3, 13A.5 and 13A.6. Unemployment: complete 13A.4.',
            note: 'Your choice decides which questions appear below.',
          },
        },
        { kind: 'textarea', id: 'otherExplanation', label: 'Provide explanation', showIf: isOneOf('activity', 'other') },
        {
          kind: 'daterange',
          id: 'dates',
          label: 'Provide dates of employment.',
          precision: 'month',
          showIf: (ctx) => !!ctx.scope.activity,
          help: { note: 'For unemployment, give the dates you were unemployed.' },
        },
        {
          kind: 'radio',
          id: 'status',
          label: 'Select the employment status for this position:',
          options: [
            { value: 'fullTime', label: 'Full-time' },
            { value: 'partTime', label: 'Part-time' },
          ],
          showIf: isEmployed,
        },

        /* ---------- 13A.1 military ---------- */
        {
          kind: 'group',
          id: 'g13A1',
          label: '13A.1 Military duty',
          showIf: isMilitary,
          help: { form: 'Complete the following if employment type is Active Duty, National Guard/Reserve, or USPHS Commissioned Corps.' },
          fields: [
            { kind: 'text', id: 'rankTitle', label: 'Provide your most recent rank/position title.', width: 'half' },
            { kind: 'text', id: 'dutyStation', label: 'Provide your assigned duty station during this period.', width: 'half' },
            address('dutyAddress', 'Provide address of duty station.', { help: { form: ADDRESS_HELP + '\n\n' + APO_HELP } }),
            ...apoPair('dutyAddress', 'Do you or did you have an APO/FPO address while at this location?', { showIf: isForeign('dutyAddress') }),
          ],
        },

        /* ---------- 13A.2 other federal, state, contractor, non-government, other ---------- */
        {
          kind: 'group',
          id: 'g13A2',
          label: '13A.2 Employer',
          showIf: isCivil,
          help: {
            form: 'Complete the following if employment type is other federal employment, state government, federal contractor, non-government, or other.',
          },
          fields: [
            { kind: 'text', id: 'employerName', label: 'Provide the name of your employer.', width: 'half' },
            { kind: 'text', id: 'positionTitle', label: 'Provide most recent position title.', width: 'half' },
            address('employerAddress', 'Provide the address of employer.', { help: { form: ADDRESS_HELP } }),
            { kind: 'phone', id: 'employerPhone', label: 'Provide telephone number', timeOfDay: true },
          ],
        },

        /* ---------- 13A.3 self-employment ---------- */
        {
          kind: 'group',
          id: 'g13A3',
          label: '13A.3 Self-employment',
          showIf: isSelf,
          help: { form: 'Complete the following if employment type is self-employment' },
          fields: [
            { kind: 'text', id: 'businessName', label: 'Provide the name of your employment.', width: 'half' },
            { kind: 'text', id: 'selfTitle', label: 'Provide most recent position title.', width: 'half' },
            address('businessAddress', 'Provide address of this employment.', { help: { form: ADDRESS_HELP } }),
            { kind: 'phone', id: 'businessPhone', label: 'Provide telephone number.', timeOfDay: true },
          ],
        },

        /* ---------- 13A.2(a) / 13A.3(a) physical work address ---------- */
        {
          kind: 'group',
          id: 'gWorkAddress',
          label: 'Physical work location',
          showIf: isOneOf('activity', ...CIVIL, 'self'),
          fields: [
            {
              kind: 'yesno',
              id: 'differentAddress',
              label: "Is/was your physical work address different than your employer's address?",
              width: 'full',
            },
            {
              kind: 'group',
              id: 'gWorkAddressYes',
              label: 'Physical work address',
              showIf: isYes('differentAddress'),
              fields: [
                address('workAddress', 'Provide the work address where you are/were physically located.', {
                  help: { form: ADDRESS_HELP },
                }),
                { kind: 'phone', id: 'workPhone', label: 'Provide the telephone number for this address.', timeOfDay: true },
                ...apoPair('workAddress', 'Do you or did you have an APO/FPO address while at this location?', { showIf: isForeign('workAddress') }),
              ],
            },
          ],
        },

        /* ---------- 13A.2(b) and 13A.1 supervisor ---------- */
        {
          kind: 'group',
          id: 'gSupervisor',
          label: 'Supervisor',
          showIf: isOneOf('activity', ...MILITARY, ...CIVIL),
          fields: [
            name('supervisorName', 'Provide the name of your supervisor.', {
              noSuffix: true,
              role: 'Supervisor',
              contactFields: ['supervisorAddress', 'supervisorPhone', 'supervisorEmail'],
            }),
            { kind: 'text', id: 'supervisorTitle', label: 'Provide the rank/position title of your supervisor.' },
            { kind: 'phone', id: 'supervisorPhone', label: "Provide supervisor's telephone number.", timeOfDay: true },
            { kind: 'email', id: 'supervisorEmail', label: 'Provide the email address of your supervisor.', naLabel: "I don't know" },
            address('supervisorAddress', 'Provide physical work location of your supervisor.', {
              help: {
                form:
                  'Provide physical work location of your supervisor. ' +
                  ADDRESS_HELP +
                  ' If you have indicated an APO/FPO address; provide physical location data with either street address, base, post, ' +
                  'embassy, unit, and country location or home port/fleet headquarter.',
              },
            }),
            ...apoPair('supervisorAddress', 'Did/does your supervisor have an APO/FPO address while at this location?', { showIf: isForeign('supervisorAddress') }),
          ],
        },

        /* ---------- 13A.2 additional periods with the same employer ---------- */
        {
          kind: 'list',
          id: 'additionalPeriods',
          label: 'Additional Periods of Activity with this Employer',
          itemLabel: 'additional period',
          addLabel: 'Add an earlier period with this employer',
          min: 0,
          required: false,
          showIf: isCivil,
          help: {
            form:
              'Provide additional periods of activity if you worked for this employer on more than one occasion at the same physical location ' +
              '(for example, if you worked at XY Plumbing in Denver, CO, during 3 separate periods of time, you would enter information concerning ' +
              'the most recent period of employment above, and provide dates, position titles, and supervisors for the two previous periods of ' +
              'employment as entries below).',
            note: 'Leave this empty if you worked here only once.',
          },
          summary: (e) => joinSummary(rangeText(e.periodDates), String(e.periodTitle ?? '')),
          fields: [
            { kind: 'daterange', id: 'periodDates', label: 'Dates', precision: 'month', allowPresent: false },
            { kind: 'text', id: 'periodTitle', label: 'Position Title', width: 'half' },
            { kind: 'text', id: 'periodSupervisor', label: 'Supervisor', width: 'half' },
          ],
        },

        /* ---------- 13A.3(b) self-employment verifier ---------- */
        {
          kind: 'group',
          id: 'gSelfVerifier',
          label: 'Self-employment verifier',
          showIf: isSelf,
          fields: verifier(
            'selfVerifier',
            'Provide the name of someone that can verify your self-employment.',
            'Does your self-employment verifier have an APO/FPO address?',
            'Self-employment verifier',
          ),
        },

        /* ---------- 13A.4 unemployment ---------- */
        {
          kind: 'group',
          id: 'g13A4',
          label: '13A.4 Unemployment verifier',
          showIf: isUnemployed,
          help: { form: 'Complete the following if employment type is unemployment.' },
          fields: verifier(
            'unemploymentVerifier',
            'Provide the name of someone that can verify your unemployment activities and means of support.',
            'Does your unemployment verifier have an APO/FPO address?',
            'Unemployment verifier',
          ),
        },

        /* ---------- 13A.5 reason for leaving ---------- */
        {
          kind: 'group',
          id: 'g13A5',
          label: '13A.5 Reason for leaving',
          showIf: isEmployed,
          help: {
            form:
              'Complete the following if employment type is Active Duty, National Guard/Reserve, USPHS Commissioned Corps, Other Federal employment, ' +
              'State Government, Federal Contractor, Non-government employment, Self-Employment, or Other.',
          },
          fields: [
            {
              kind: 'textarea',
              id: 'reasonForLeaving',
              label: 'Provide the reason for leaving the employment activity.',
              showIf: hasEnded,
            },
            followingList(
              'incidentList',
              [
                'Fired',
                'Quit after being told you would be fired',
                'Left by mutual agreement following charges or allegations of misconduct',
                'Left by mutual agreement following notice of unsatisfactory performance',
              ],
              { showIf: inLast7 },
            ),
            {
              kind: 'yesno',
              id: 'incidentGate',
              label: 'For this employment have any of the following happened to you in the last seven (7) years?',
              showIf: inLast7,
              width: 'full',
              help: {
                form:
                  'Fired, quit after being told you would be fired, left by mutual agreement following charges or allegations of misconduct, ' +
                  'left by mutual agreement following notice of unsatisfactory performance. (If NO, proceed to 13A.6)',
                note: 'Only asked when this activity falls within the last 7 years.',
              },
            },
            {
              kind: 'group',
              id: 'gIncidents',
              label: 'Incident details',
              showIf: (ctx) => inLast7(ctx) && isYes('incidentGate')(ctx),
              fields: [
                { kind: 'checkboxes', id: 'incidentTypes', label: 'Select your type of incident:', options: INCIDENTS },
                ...incident('fired', 'Provide the reason for being fired.', 'Provide the date you were fired.'),
                ...incident('quit', 'Provide the reason for quitting.', 'Provide the date you quit after being told you would be fired.'),
                ...incident(
                  'misconduct',
                  'Provide the charges or allegations of misconduct.',
                  'Provide the date you left following charges or allegations of misconduct.',
                ),
                ...incident(
                  'performance',
                  'Provide the reason(s) for unsatisfactory performance.',
                  'Provide the date you left by mutual agreement following a notice of unsatisfactory performance.',
                ),
              ],
            },
          ],
        },

        /* ---------- 13A.6 discipline ---------- */
        {
          kind: 'group',
          id: 'g13A6',
          label: '13A.6 Workplace discipline',
          showIf: (ctx) => isEmployed(ctx) && inLast7(ctx),
          help: {
            form:
              'Complete the following if employment type is Active Duty, National Guard/Reserve, USPHS Commissioned Corps, Other Federal employment, ' +
              'State Government, Federal Contractor, Non-government employment, Self-Employment, or Other.',
            note: 'Only asked when this activity falls within the last 7 years.',
          },
          fields: [
            {
              kind: 'yesno',
              id: 'disciplineGate',
              label:
                'For this employment, in the last seven (7) years have you received a written warning, been officially reprimanded, suspended, ' +
                'or disciplined for misconduct in the workplace, such as a violation of security policy?',
              width: 'full',
            },
            {
              kind: 'list',
              id: 'discipline',
              label: 'Warnings, reprimands, suspensions or discipline',
              itemLabel: 'incident',
              showIf: isYes('disciplineGate'),
              summary: (e) => {
                const d = (e.date as { value?: string } | undefined)?.value;
                return joinSummary(d, String(e.reason ?? '').slice(0, 60));
              },
              fields: [
                { kind: 'textarea', id: 'reason', label: 'Provide the reason(s) for being warned, reprimanded, suspended or disciplined.' },
                { kind: 'date', id: 'date', label: 'Date', precision: 'month', width: 'half' },
              ],
            },
          ],
        },
      ],
    },
  ],
};
