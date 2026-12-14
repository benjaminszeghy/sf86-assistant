import type { SectionDef } from '../schema/types';
import { gate, isYes, joinSummary, name, placeText, rangeText } from './common';

const answered = (id: string) => (ctx: { scope: Record<string, unknown> }) => !!ctx.scope[id];

export const s10: SectionDef = {
  id: '10',
  title: 'Dual/Multiple Citizenship & Foreign Passport Information',
  group: 'Identity',
  lookback: 'Ever',
  help: {
    note: 'Two questions: any citizenship you have ever held besides U.S. citizenship (10.1), and any passport or travel identity card ever issued to you by another country (10.2), even if expired or surrendered.',
  },
  fields: [
    /* ---------- 10.1 ---------- */
    gate('hasDual', '10.1 Do you now or have you EVER held dual/multiple citizenships?'),
    {
      kind: 'list',
      id: 'citizenships',
      label: 'Other citizenships',
      itemLabel: 'citizenship',
      addLabel: 'Add a citizenship',
      showIf: isYes('hasDual'),
      help: { form: "Complete the following if you answered 'Yes' to having EVER held dual/multiple citizenships." },
      summary: (e) => joinSummary(String(e.country ?? ''), rangeText(e.dates)),
      fields: [
        { kind: 'country', id: 'country', label: 'Provide country of citizenship.' },
        { kind: 'textarea', id: 'howAcquired', label: 'How did you acquire this non-U.S. citizenship you now have or previously had?' },
        {
          kind: 'daterange',
          id: 'dates',
          label: 'During what period of time did you hold citizenship with this country?',
          precision: 'month',
          help: {
            form:
              'Provide the date range that you held this citizenship, beginning with the date it was acquired through its termination or "Present," whichever is appropriate.',
          },
        },
        { kind: 'yesno', id: 'renounced', label: 'Have you taken any action to renounce your foreign citizenship?' },
        { kind: 'textarea', id: 'renouncedExplanation', label: 'Provide explanation', showIf: answered('renounced') },
        { kind: 'yesno', id: 'currentlyHold', label: 'Do you currently hold citizenship with this country?' },
        { kind: 'textarea', id: 'currentlyHoldExplanation', label: 'Provide explanation', showIf: answered('currentlyHold') },
      ],
    },

    /* ---------- 10.2 ---------- */
    gate('hasForeignPassport', '10.2 Have you EVER been issued a passport (or identity card for travel) by a country other than the U.S.?'),
    {
      kind: 'list',
      id: 'passports',
      label: 'Foreign passports and travel identity cards',
      itemLabel: 'passport',
      addLabel: 'Add a passport or identity card',
      showIf: isYes('hasForeignPassport'),
      help: {
        form: "Complete the following if you answered 'Yes' to having been issued a passport (or identity card for travel) by a country other than the U.S.",
      },
      summary: (e) => joinSummary(String(e.country ?? ''), placeText(e.place)),
      fields: [
        { kind: 'country', id: 'country', label: 'Provide the country in which the passport (or identity card) was issued.', width: 'half' },
        { kind: 'date', id: 'issueDate', label: 'Provide the date the passport (or identity card) was issued. (Month/Day/Year)', precision: 'day', width: 'half' },
        { kind: 'address', id: 'place', label: 'Provide the place the passport (or identity card) was issued.', street: false, zip: false },
        name('passportName', 'Provide the name in which passport (or identity card) was issued.', { person: 'self' }),
        { kind: 'text', id: 'number', label: 'Provide the passport (or identity card) number.', sensitive: true, width: 'half' },
        {
          kind: 'date',
          id: 'expirationDate',
          label: 'Provide the passport (or identity card) expiration date. (Month/Day/Year)',
          precision: 'day',
          width: 'half',
        },
        { kind: 'yesno', id: 'usedForTravel', label: 'Have you EVER used this passport (or identity card) for foreign travel?' },
        {
          kind: 'list',
          id: 'trips',
          label: 'Provide the countries to which you traveled on this passport (or identity card) and the dates involved with each.',
          itemLabel: 'country visited',
          addLabel: 'Add a country',
          showIf: isYes('usedForTravel'),
          summary: (e) => joinSummary(String(e.country ?? ''), rangeText(e.dates)),
          fields: [
            { kind: 'country', id: 'country', label: 'Country', width: 'half' },
            { kind: 'daterange', id: 'dates', label: 'Dates', precision: 'month' },
          ],
        },
      ],
    },
  ],
};
