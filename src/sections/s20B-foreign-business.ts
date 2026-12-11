import type { SectionDef } from '../schema/types';
import { address, gate, isYes, joinSummary, name, nameText, rangeText } from './common';
import { FOREIGN_NATIONAL, IMMEDIATE_FAMILY, countryPair, dateText } from './s20-kit';

const str = (v: unknown) => (typeof v === 'string' ? v : '');

const Q1 =
  'Have you in the last seven (7) years provided advice or support to any individual associated with a foreign business or other ' +
  'foreign organization that you have not previously listed as a former employer? (Answer "No" if all your advice or support was ' +
  'authorized pursuant to official U.S. Government business.)';
const Q2 =
  'Have you, your spouse or legally recognized civil union/domestic partner, cohabitant, or any member of your immediate family in ' +
  'the last seven (7) years been asked to provide advice or serve as a consultant, even informally, by any foreign government ' +
  "official or agency? (Answer 'No' if all the advice or support was authorized pursuant to official U.S. Government business.)";
const Q3 =
  'Has any foreign national in the last seven (7) years offered you a job, asked you to work as a consultant, or consider employment with them?';
const Q4 =
  'Have you in the last seven (7) years been involved in any other type of business venture with a foreign national not described ' +
  'above (own, co-own, serve as business consultant, provide financial support, etc.)?';
const Q5 =
  'Have you in the last seven (7) years attended or participated in any conferences, trade shows, seminars, or meetings outside the ' +
  'U.S.? (Do not include those you attended or participated in on official business for the U.S. government.)';
const Q6 =
  'Have you or any member of your immediate family in the last seven (7) years had any contact with a foreign government, its ' +
  'establishment (such as embassy, consulate, agency, military service, intelligence or security service, etc.) or its ' +
  "representatives, whether inside or outside the U.S.? (Answer 'No' if the contact was for routine visa applications and border " +
  'crossings related to either official U.S. Government travel, foreign travel on a U.S. passport, or as a U.S. military service ' +
  'member in conjunction with a U.S. Government military duty.)';
const Q7 =
  'Have you in the last seven (7) years sponsored any foreign national to come to the U.S. as a student, for work, or for permanent residence?';
const Q8 = 'Have you EVER held political office in a foreign country?';
const Q9 = 'Have you EVER voted in the election of a foreign country?';

const IMMEDIATE_FAMILY_6 =
  "For this question, 'Immediate Family' means your spouse, parents, step-parents, siblings, half and step- siblings, children, " +
  'step-children, and cohabitant.';

const cityCountry = {
  form: '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)',
};

export const s20B: SectionDef = {
  id: '20B',
  title: 'Foreign Business, Professional Activities, and Foreign Government Contacts',
  group: 'Foreign activities',
  lookback: '7 years',
  help: {
    form: FOREIGN_NATIONAL,
    note:
      'Nine yes/no questions. 20B.1 to 20B.7 cover the last 7 years; 20B.8 (foreign political office) and 20B.9 (voting in a foreign election) are EVER. ' +
      'Activities done entirely on official U.S. Government business are excluded where the question says so.',
  },
  fields: [
    /* ---------- 20B.1 ---------- */
    gate('hasAdvice', '20B.1 Advice or support to someone associated with a foreign business or organization', {
      form: Q1,
      note: 'Covers consulting or informal help you gave that is not already listed as employment in Section 13A.',
    }),
    {
      kind: 'list',
      id: 'advice',
      label: 'Advice or support provided',
      itemLabel: 'advice or support',
      addLabel: 'Add an entry',
      showIf: isYes('hasAdvice'),
      summary: (e) => joinSummary(str(e.organization), rangeText(e.dates)),
      fields: [
        name('name', 'Provide the name of the individual to whom advice or support was provided.'),
        { kind: 'text', id: 'organization', label: 'Provide the name of the foreign organization or foreign business with whom the individual is associated.', width: 'full' },
        { kind: 'country', id: 'country', label: 'Provide the country of origin for the organization or business.', width: 'half' },
        { kind: 'textarea', id: 'description', label: 'Provide a description of advice/support provided.' },
        { kind: 'daterange', id: 'dates', label: 'Provide the date(s) during which this advice or support was provided.', precision: 'month' },
        { kind: 'textarea', id: 'compensation', label: 'Describe what compensation, if any, was provided for your service.' },
      ],
    },

    /* ---------- 20B.2 ---------- */
    gate('hasGovRequest', '20B.2 Asked to advise or consult for a foreign government official or agency', {
      form: `${Q2}\n\n${IMMEDIATE_FAMILY}`,
    }),
    {
      kind: 'list',
      id: 'govRequests',
      label: 'Requests from foreign government officials or agencies',
      itemLabel: 'request',
      addLabel: 'Add a request',
      showIf: isYes('hasGovRequest'),
      summary: (e) => joinSummary(str(e.agency), str(e.country), dateText(e.date)),
      fields: [
        name('official', 'Provide the name of the government official.'),
        { kind: 'text', id: 'agency', label: 'Provide the name of the agency.', width: 'half' },
        { kind: 'country', id: 'country', label: 'Provide the country with which the government official or agency is affiliated.', width: 'half' },
        { kind: 'date', id: 'date', label: 'Provide the date of the request. (Month/Year)', precision: 'month' },
        { kind: 'textarea', id: 'circumstances', label: 'Provide the circumstances of request.' },
      ],
    },

    /* ---------- 20B.3 ---------- */
    gate('hasJobOffer', '20B.3 Job or consulting offer from a foreign national', {
      form: `${Q3}\n\n${FOREIGN_NATIONAL}`,
    }),
    {
      kind: 'list',
      id: 'jobOffers',
      label: 'Offers from foreign nationals',
      itemLabel: 'offer',
      addLabel: 'Add an offer',
      showIf: isYes('hasJobOffer'),
      summary: (e) => joinSummary(nameText(e.name), dateText(e.date)),
      fields: [
        name('name', 'Provide the name of the foreign national who made the offer.'),
        { kind: 'textarea', id: 'position', label: 'Provide a description of the position offered.' },
        { kind: 'date', id: 'date', label: 'Provide the date when this offer was extended. (Month/Year)', precision: 'month' },
        address('location', 'Provide location of where this occurred.', { street: false, help: cityCountry }),
        { kind: 'yesno', id: 'accepted', label: 'Did you accept the offer?', width: 'full' },
        { kind: 'textarea', id: 'explanation', label: 'Explanation' },
      ],
    },

    /* ---------- 20B.4 ---------- */
    gate('hasVenture', '20B.4 Other business venture with a foreign national', {
      form: `${Q4}\n\n${FOREIGN_NATIONAL}`,
    }),
    {
      kind: 'list',
      id: 'ventures',
      label: 'Business ventures with foreign nationals',
      itemLabel: 'business venture',
      addLabel: 'Add a business venture',
      showIf: isYes('hasVenture'),
      summary: (e) => joinSummary(nameText(e.name), rangeText(e.dates)),
      fields: [
        name('name', 'Provide the full name of this foreign national.'),
        address('address', 'Provide the full current address of this foreign national.', { help: cityCountry }),
        ...countryPair('citizenship', 'Citizenship of this foreign national'),
        { kind: 'textarea', id: 'description', label: 'Provide a description of the business venture.' },
        { kind: 'text', id: 'relationship', label: 'Provide your relationship to this foreign national.', width: 'half' },
        { kind: 'text', id: 'association', label: 'Provide the nature of association with this business venture.', width: 'half' },
        { kind: 'daterange', id: 'dates', label: 'Provide the length of time you have been involved in the business venture.', precision: 'month' },
        { kind: 'text', id: 'position', label: 'Provide the position you held.', width: 'half' },
        { kind: 'textarea', id: 'service', label: 'Provide the service you provided.' },
        { kind: 'textarea', id: 'financialSupport', label: 'Provide the financial support involved.' },
        { kind: 'textarea', id: 'compensation', label: 'Provide a description of what compensation was provided for your service.' },
      ],
    },

    /* ---------- 20B.5 ---------- */
    gate('hasEvent', '20B.5 Conferences, trade shows, seminars or meetings outside the U.S.', { form: Q5 }),
    {
      kind: 'list',
      id: 'events',
      label: 'Events outside the U.S.',
      itemLabel: 'event',
      addLabel: 'Add an event',
      showIf: isYes('hasEvent'),
      summary: (e) => joinSummary(str(e.event), [e.city, e.country].filter(Boolean).join(', '), rangeText(e.dates)),
      fields: [
        { kind: 'textarea', id: 'event', label: 'Provide the name and description of event.' },
        { kind: 'text', id: 'city', label: 'Provide the city where the event was held.', width: 'half' },
        { kind: 'country', id: 'country', label: 'Provide the country where the event was held.', width: 'half' },
        { kind: 'daterange', id: 'dates', label: 'Provide the dates for the event.', precision: 'month' },
        { kind: 'textarea', id: 'purpose', label: 'Provide the purpose of the event.' },
        { kind: 'text', id: 'sponsor', label: 'Provide the name of sponsoring organization.', width: 'full' },
        { kind: 'yesno', id: 'hasContacts', label: 'Was there any subsequent contact with any foreign nationals as a result of the event?', width: 'full' },
        {
          kind: 'list',
          id: 'contacts',
          label: 'Provide explanation for each contact.',
          itemLabel: 'contact',
          addLabel: 'Add a contact',
          showIf: isYes('hasContacts'),
          summary: (c, i) => `Contact #${i + 1}${c.explanation ? ': ' + str(c.explanation).slice(0, 60) : ''}`,
          fields: [{ kind: 'textarea', id: 'explanation', label: 'Contact explanation' }],
        },
      ],
    },

    /* ---------- 20B.6 ---------- */
    gate('hasGovContact', '20B.6 Contact with a foreign government, its establishment or representatives', {
      form: `${Q6}\n\n${IMMEDIATE_FAMILY_6}`,
      note: 'Routine visa applications and border crossings on a U.S. passport, official travel or U.S. military duty do not count.',
    }),
    {
      kind: 'list',
      id: 'govContacts',
      label: 'Foreign government contacts',
      itemLabel: 'contact',
      addLabel: 'Add a contact',
      showIf: isYes('hasGovContact'),
      summary: (e) => joinSummary(str(e.establishment), str(e.government1), dateText(e.date)),
      fields: [
        name('individual', 'Provide the name of the individual involved in the contact.', {
          help: { note: 'You, or the member of your immediate family who had the contact.' },
        }),
        address('location', 'Provide the location of the contact.', { street: false, help: cityCountry }),
        { kind: 'date', id: 'date', label: 'Provide the date of contact. (Month/Year)', precision: 'month' },
        ...countryPair('government', 'Foreign government involved'),
        {
          kind: 'text',
          id: 'establishment',
          label: 'Provide the type of establishment (such as embassy, consulate, agency, military service, intelligence or security service, etc.) involved.',
          width: 'full',
        },
        { kind: 'textarea', id: 'representatives', label: 'Provide the names of the foreign representatives involved in contact.' },
        { kind: 'textarea', id: 'purpose', label: 'Provide the purpose/circumstances of contact.' },
        {
          kind: 'yesno',
          id: 'hasSubsequent',
          label: 'Was there any subsequent contact initiated by you, your immediate family member, or a representative of the foreign organization?',
          width: 'full',
        },
        { kind: 'textarea', id: 'subsequentPurpose', label: 'Provide the purpose of the subsequent contact', showIf: isYes('hasSubsequent') },
        {
          kind: 'date',
          id: 'subsequentDate',
          label: 'Provide date of most recent contact (Month/Day/Year)',
          precision: 'day',
          showIf: isYes('hasSubsequent'),
        },
        { kind: 'textarea', id: 'futurePlans', label: 'Provide plans for future contact', showIf: isYes('hasSubsequent') },
      ],
    },

    /* ---------- 20B.7 ---------- */
    gate('hasSponsored', '20B.7 Sponsored a foreign national to come to the U.S.', { form: `${Q7}\n\n${FOREIGN_NATIONAL}` }),
    {
      kind: 'list',
      id: 'sponsored',
      label: 'Sponsored foreign nationals',
      itemLabel: 'sponsored foreign national',
      addLabel: 'Add a sponsored foreign national',
      showIf: isYes('hasSponsored'),
      summary: (e) => joinSummary(nameText(e.name), rangeText(e.stay)),
      fields: [
        name('name', 'Provide the name of the sponsored foreign national.'),
        { kind: 'date', id: 'dob', label: 'Provide the date of birth for the sponsored foreign national. (Month/Year)', precision: 'month' },
        address('pob', 'Provide the place of birth for the sponsored foreign national.', { street: false, zip: false }),
        ...countryPair('citizenship', 'Country of citizenship for the sponsored foreign national'),
        address('currentAddress', 'Provide the current street address of the sponsored foreign national.', {
          naLabel: "I don't know",
          help: cityCountry,
        }),
        address('usAddress', 'Provide the address of the sponsored foreign national while residing in the U.S.', {
          naLabel: 'Not applicable',
        }),
        { kind: 'daterange', id: 'stay', label: 'Provide the dates of stay in the U.S. for the sponsored foreign national.', precision: 'month' },
        { kind: 'textarea', id: 'stayPurpose', label: 'Provide the purpose of stay in the U.S. for the sponsored foreign national.' },
        { kind: 'textarea', id: 'sponsorPurpose', label: 'Provide the purpose of your sponsorship for the sponsored foreign national.' },
        {
          kind: 'text',
          id: 'organization',
          label: 'Provide the name of the organization through which sponsorship was arranged, if applicable.',
          naLabel: 'Not applicable',
          width: 'full',
        },
        address('organizationAddress', 'Provide the address of the organization through which sponsorship was arranged, if applicable.', {
          naLabel: 'Not applicable',
          help: cityCountry,
        }),
      ],
    },

    /* ---------- 20B.8 ---------- */
    gate('hasOffice', '20B.8 Held political office in a foreign country (EVER)', { form: Q8 }),
    {
      kind: 'list',
      id: 'offices',
      label: 'Foreign political offices',
      itemLabel: 'political office',
      addLabel: 'Add a political office',
      showIf: isYes('hasOffice'),
      summary: (e) => joinSummary(str(e.position), str(e.country), rangeText(e.dates)),
      fields: [
        { kind: 'text', id: 'position', label: 'Provide the position held.', width: 'half' },
        { kind: 'country', id: 'country', label: 'Provide the name of the country involved.', width: 'half' },
        { kind: 'daterange', id: 'dates', label: 'Provide the dates you held political office.', precision: 'month' },
        { kind: 'textarea', id: 'reason', label: 'Provide the reason(s) for these activities.' },
        { kind: 'textarea', id: 'eligibility', label: 'Provide your current eligibility to hold political office in a foreign country.' },
      ],
    },

    /* ---------- 20B.9 ---------- */
    gate('hasVoted', '20B.9 Voted in the election of a foreign country (EVER)', { form: Q9 }),
    {
      kind: 'list',
      id: 'votes',
      label: 'Foreign elections',
      itemLabel: 'election',
      addLabel: 'Add an election',
      showIf: isYes('hasVoted'),
      summary: (e) => joinSummary(str(e.country), dateText(e.date)),
      fields: [
        { kind: 'country', id: 'country', label: 'Provide the name of the country involved.', width: 'half' },
        { kind: 'date', id: 'date', label: 'Provide the date you voted in the foreign election. (Month/Year)', precision: 'month' },
        { kind: 'textarea', id: 'reason', label: 'Provide the reason(s) for these activities.' },
        { kind: 'textarea', id: 'eligibility', label: 'Provide your current eligibility to vote in a foreign country.' },
      ],
    },
  ],
};
