import type { SectionDef } from '../schema/types';
import {
  address,
  apoPair,
  hasChecked,
  isForeign,
  isOneOf,
  joinSummary,
  name,
  phoneTrio,
  placeText,
  rangeText,
  withinLastYears,
} from './common';

const recent = withinLastYears('dates', 3);

export const s11: SectionDef = {
  id: '11',
  title: 'Where You Have Lived',
  group: 'History',
  lookback: '10 years',
  help: {
    form:
      'List the places where you have lived beginning with your present residence and working back 10 years. ' +
      'Residences for the entire period must be accounted for without breaks. Indicate the actual physical location of your residence, ' +
      'not a Post Office box or a permanent residence when you were not physically located there. If you split your time between one or ' +
      'more residences during a time period, you must list all residences. Do not list residence before your 18th birthday unless to ' +
      'provide a minimum of 2 years residence history.\n\n' +
      'You are not required to list temporary locations of less than 90 days that did not serve as your permanent or mailing address.\n\n' +
      'For any address in the last 3 years, provide a person who knew you at that address, and who preferably still lives in that area. ' +
      'Do not list people who knew you for residences completely outside this 3-year period, and do not list your spouse, cohabitant or ' +
      'other relatives as the verifier for periods of residence.',
    note: 'Start with where you live now and work backward. The timeline turns red wherever a month is not covered; click a gap to add a residence for it. College dorms, military housing and time abroad all count.',
  },
  coverage: [
    {
      list: 'residences',
      range: 'dates',
      years: 10,
      from18: { minYears: 2 },
      label: 'Residence history',
      shortGapMonths: 2,
      shortGapNote:
        'Fine if you were only at temporary places for under 90 days that were not your permanent or mailing address (the form does not require those). Otherwise add the residence.',
    },
  ],
  fields: [
    {
      kind: 'list',
      id: 'residences',
      label: 'Residences',
      itemLabel: 'residence',
      addLabel: 'Add a residence',
      summary: (e) => joinSummary(rangeText(e.dates), placeText(e.address)),
      fields: [
        {
          kind: 'daterange',
          id: 'dates',
          label: 'Dates of residence',
          precision: 'month',
          help: { form: 'Provide dates of residence. (Month/Year)' },
        },
        {
          kind: 'radio',
          id: 'type',
          label: 'Is/was this residence:',
          options: [
            { value: 'owned', label: 'Owned by you' },
            { value: 'rented', label: 'Rented or leased by you' },
            { value: 'military', label: 'Military housing' },
            { value: 'other', label: 'Other' },
          ],
        },
        { kind: 'text', id: 'typeOther', label: 'Explanation', showIf: isOneOf('type', 'other') },
        address('address', 'Street address', {
          help: {
            form:
              'Provide the street address. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.) ' +
              'Indicate the actual physical location of your residence, not a Post Office box.',
          },
        }),
        ...apoPair('address', 'Did you have an APO/FPO address while at this location?', { showIf: isForeign('address') }),
        {
          kind: 'group',
          id: 'verifier',
          label: 'Person who knew you at this address',
          showIf: recent,
          help: {
            form:
              'Provide the name of a neighbor, landlord (if rental), or other person who knows you at this address. ' +
              'Do not list your spouse, cohabitant or other relatives.',
            note: 'Needed because this residence falls within the last 3 years. Pick someone who still lives in the area if you can.',
          },
          fields: [
            name('verifierName', 'Name', {
              role: 'Residence verifier',
              contactFields: ['verifierAddress', 'verifierEvening', 'verifierDaytime', 'verifierCell', 'verifierEmail'],
            }),
            {
              kind: 'date',
              id: 'verifierLastContact',
              label: 'Date of last contact',
              precision: 'month',
            },
            {
              kind: 'checkboxes',
              id: 'verifierRelationship',
              label: 'Your relationship to this person (check all that apply)',
              options: [
                { value: 'neighbor', label: 'Neighbor' },
                { value: 'friend', label: 'Friend' },
                { value: 'landlord', label: 'Landlord' },
                { value: 'business', label: 'Business associate' },
                { value: 'other', label: 'Other' },
              ],
            },
            {
              kind: 'text',
              id: 'verifierRelationshipOther',
              label: 'Explain "Other" relationship',
              showIf: hasChecked('verifierRelationship', 'other'),
            },
            ...phoneTrio('verifier'),
            { kind: 'email', id: 'verifierEmail', label: 'E-mail address', naLabel: "I don't know" },
            address('verifierAddress', 'Street address for this person (including apartment number)'),
            ...apoPair('verifierAddress', 'Does the person who knew you have an APO/FPO address?', {
              showIf: isForeign('verifierAddress'),
            }),
          ],
        },
      ],
    },
  ],
};
