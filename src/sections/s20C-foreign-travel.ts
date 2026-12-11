import type { SectionDef } from '../schema/types';
import { and, gate, hasChecked, isOneOf, isYes, joinSummary, rangeText } from './common';
import { yesExplain } from './s20-kit';

const str = (v: unknown) => (typeof v === 'string' ? v : '');

const TRAVEL_Q = 'Have you traveled outside the U.S. in the last seven (7) years?';
const SOLELY_Q =
  'Has your travel in the last seven (7) years been solely for U.S. Government business/military overseas assignment on official ' +
  'government orders (i.e., no personal trips in conjunction with the official U.S. Government business)?';
const TRIPS_FORM =
  "Complete the following if you responded 'Yes' to having traveled outside the U.S. in the last seven (7) years for other than " +
  'solely U.S. Government business. Provide information about all such trips made outside the United States including personal ' +
  'trips made in conjunction with official U.S. Government business on official government orders.';

const DAYS_LABEL: Record<string, string> = {
  '1-5': '1-5 days',
  '6-10': '6-10 days',
  '11-20': '11-20 days',
  '21-30': '21-30 days',
  '30+': 'More than 30 days',
  many: 'Many short trips',
};

export const s20C: SectionDef = {
  id: '20C',
  title: 'Foreign Travel',
  group: 'Foreign activities',
  lookback: '7 years',
  help: {
    form: TRIPS_FORM,
    note:
      'List each country you visited on each trip, personal or business, in the last 7 years. If every trip was solely on official U.S. Government orders, answer YES to the second question and you are done.',
  },
  fields: [
    gate('traveled', TRAVEL_Q, { form: TRAVEL_Q }),
    gate('solelyGov', 'Has your travel been solely for U.S. Government business/military overseas assignment on official government orders?', {
      form: `${SOLELY_Q}\n\n(If YES, proceed to Section 21)`,
      note: 'Answer NO if any trip was personal, including leave or sightseeing taken while on official orders.',
    }, { showIf: isYes('traveled') }),
    {
      kind: 'list',
      id: 'trips',
      label: 'Foreign travel',
      itemLabel: 'trip',
      addLabel: 'Add a trip',
      showIf: and(isYes('traveled'), isOneOf('solelyGov', 'no')),
      help: { form: TRIPS_FORM, note: 'Add one entry per country visited. A trip through several countries gets one entry for each country.' },
      summary: (e) => joinSummary(str(e.country), rangeText(e.dates), DAYS_LABEL[str(e.days)]),
      fields: [
        { kind: 'country', id: 'country', label: 'Provide the country visited.', width: 'half' },
        { kind: 'daterange', id: 'dates', label: 'Provide the dates of your travel to this country.', precision: 'month' },
        {
          kind: 'radio',
          id: 'days',
          label: 'Provide the total number of days involved in the visit.',
          options: [
            { value: '1-5', label: '1-5' },
            { value: '6-10', label: '6-10' },
            { value: '11-20', label: '11-20' },
            { value: '21-30', label: '21-30' },
            { value: '30+', label: 'More than 30' },
            { value: 'many', label: 'Many short trips' },
          ],
        },
        {
          kind: 'checkboxes',
          id: 'purpose',
          label: 'Provide the purpose of the travel to this country (Check all that apply).',
          options: [
            { value: 'business', label: 'Business/Professional conference' },
            { value: 'family', label: 'Visit family or friends' },
            { value: 'education', label: 'Education' },
            { value: 'tradeShows', label: 'Trade shows, conferences, and seminars' },
            { value: 'volunteer', label: 'Volunteer activities' },
            { value: 'tourism', label: 'Tourism' },
            { value: 'other', label: 'Other' },
          ],
        },
        { kind: 'text', id: 'purposeOther', label: 'Explain "Other" purpose', showIf: hasChecked('purpose', 'other') },
        ...yesExplain(
          'detained',
          'While traveling to, or in this country, were you questioned, searched, or otherwise detained (other than for normal customs requirements) by the local customs or security service officials when entering or leaving this country?',
        ),
        ...yesExplain('police', 'While traveling to or in this country, were you involved in any encounter with the police?'),
        ...yesExplain(
          'intelContact',
          'While traveling to or in this country, were you contacted by, or in contact with any person known or suspected of being involved or associated with foreign intelligence, terrorist, security, or military organizations?',
        ),
        ...yesExplain(
          'ciIssues',
          'While traveling to, or in this country, were you involved in any counterintelligence or security issues not reported?',
        ),
        ...yesExplain(
          'undueInterest',
          'While traveling to or in this country, were you contacted by, or in contact with anyone exhibiting excessive knowledge of or undue interest in you or your job?',
        ),
        ...yesExplain(
          'soughtInfo',
          'While traveling to or in this country, were you contacted by, or in contact with anyone attempting to obtain classified information or unclassified, sensitive information?',
        ),
        ...yesExplain(
          'coerced',
          'While traveling to, or in this country, were you threatened, coerced, or pressured in any way to cooperate with a foreign government official or foreign intelligence or security service?',
        ),
      ],
    },
  ],
};
