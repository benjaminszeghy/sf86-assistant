import type { AddressValue, ChoiceOption, Condition, Field, Help, SectionDef } from '../schema/types';
import {
  address,
  and,
  apoPair,
  gate,
  isForeign,
  isOneOf,
  isYes,
  joinSummary,
  name,
  nameText,
  rangeText,
} from './common';
import { formatStored } from '../engine/dates';

/* ---------- helpers shared by Sections 17 and 18 ---------- */

/** Citizenship documents a foreign-born U.S. citizen may hold (form's "Born Abroad", "Naturalized", "Derived"). */
export const CITIZEN_DOCS: ChoiceOption[] = [
  { value: 'fs240', label: 'Born abroad to U.S. parents: FS 240 or 545' },
  { value: 'ds1350', label: 'Born abroad to U.S. parents: DS 1350' },
  { value: 'natAlienReg', label: 'Naturalized: Alien Registration (on Certificate of Naturalization)' },
  { value: 'natI551', label: 'Naturalized: Permanent Resident Card (I-551)' },
  { value: 'natCert', label: 'Naturalized: Certificate of Naturalization (N550 or N570)' },
  { value: 'derAlienReg', label: 'Derived: Alien Registration (on Certificate of Citizenship)' },
  { value: 'derI551', label: 'Derived: Permanent Resident Card (I-551)' },
  { value: 'derCert', label: 'Derived: Certificate of Citizenship (N560 or N561)' },
];

/** Documents a foreign-born person who is not a U.S. citizen may hold. */
export const NONCITIZEN_DOCS: ChoiceOption[] = [
  { value: 'i551', label: 'Not a U.S. citizen: I-551 Permanent Resident' },
  { value: 'i766', label: 'Not a U.S. citizen: I-766 Employment Authorization' },
  { value: 'visa', label: 'Not a U.S. citizen: U.S. Visa (red foil number)' },
  { value: 'i94', label: 'Not a U.S. citizen: I-94 Arrival-Departure Record' },
  { value: 'i20', label: 'Not a U.S. citizen: I-20 Certificate of Eligibility for Non-Immigrant-F1-Student' },
  { value: 'ds2019', label: 'Not a U.S. citizen: DS-2019 Certificate of Eligibility of Exchange Visitor-J1-Status' },
];

export const OTHER_DOC: ChoiceOption = { value: 'other', label: 'Other (Provide explanation)' };

/** Condition: the person holds U.S. citizenship per Country #1 / Country #2. */
export const isUsCitizen =
  (prefix: string): Condition =>
  (ctx) =>
    ctx.scope[`${prefix}Citizenship1`] === 'United States' || ctx.scope[`${prefix}Citizenship2`] === 'United States';

/** Condition: Country #1 of citizenship is answered and neither country is the United States. */
export const isNonCitizen =
  (prefix: string): Condition =>
  (ctx) =>
    !!ctx.scope[`${prefix}Citizenship1`] && !isUsCitizen(prefix)(ctx);

/** Condition: address `id` is filled in and inside the United States (the address input stores no country for U.S.). */
export const isUsAddress =
  (id: string): Condition =>
  (ctx) => {
    const a = ctx.scope[id] as AddressValue | undefined;
    return !!a && !a.country && !!(a.city || a.state || a.street || a.zip);
  };

export const not =
  (c: Condition): Condition =>
  (ctx) =>
    !c(ctx);

export const or =
  (...conds: Condition[]): Condition =>
  (ctx) =>
    conds.some((c) => c(ctx));

/** Country #1 (required) and Country #2 (optional) of citizenship. */
export function citizenshipFields(prefix: string, label: string): Field[] {
  return [
    { kind: 'country', id: `${prefix}Citizenship1`, label: `${label} Country #1`, width: 'half' },
    { kind: 'country', id: `${prefix}Citizenship2`, label: 'Country #2', required: false, width: 'half' },
  ];
}

/** One citizenship / residence document: type, explanation for Other, number (sensitive), optional expiration. */
export function documentFields(
  prefix: string,
  opts: { label: string; options: ChoiceOption[]; showIf?: Condition; expiration?: boolean; help?: Help },
): Field[] {
  const show = opts.showIf;
  const within = (c: Condition) => (show ? and(show, c) : c);
  const fields: Field[] = [
    {
      kind: 'select',
      id: `${prefix}DocType`,
      label: opts.label,
      options: [...opts.options, OTHER_DOC],
      showIf: show,
      help: opts.help,
    },
    { kind: 'text', id: `${prefix}DocOther`, label: 'Explanation of other documentation', showIf: within(isOneOf(`${prefix}DocType`, 'other')) },
    { kind: 'text', id: `${prefix}DocNumber`, label: 'Document number', sensitive: true, showIf: show, width: 'half' },
  ];
  if (opts.expiration) {
    fields.push({
      kind: 'date',
      id: `${prefix}DocExpiration`,
      label: 'Document expiration date, if applicable',
      precision: 'day',
      required: false,
      showIf: show,
      width: 'half',
    });
  }
  return fields;
}

/** "Provide other names used ..." with dates and the "Maiden name?" flag, behind a YES/NO. */
export function otherNamesFields(prefix: string, question: string, listLabel: string, help?: Help, withReason = false): Field[] {
  const fields: Field[] = [
    name(`${prefix}OtherName`, 'Other name', { person: 'alias' }),
    { kind: 'daterange', id: `${prefix}OtherNameDates`, label: 'Dates used', precision: 'month' },
    { kind: 'yesno', id: `${prefix}OtherNameMaiden`, label: 'Maiden name?' },
  ];
  if (withReason) fields.push({ kind: 'text', id: `${prefix}OtherNameReason`, label: 'Provide the reason(s) why the name changed.' });
  return [
    gate(`${prefix}HasOtherNames`, question, help),
    {
      kind: 'list',
      id: `${prefix}OtherNames`,
      label: listLabel,
      itemLabel: 'other name',
      showIf: isYes(`${prefix}HasOtherNames`),
      summary: (e) => joinSummary(nameText(e[`${prefix}OtherName`]), rangeText(e[`${prefix}OtherNameDates`])),
      fields,
    },
  ];
}

export function dateText(v: unknown): string {
  const d = (v ?? {}) as { value?: string };
  return d.value ? formatStored(d.value) : '';
}

/* ---------- Section 17 ---------- */

const STATUS: ChoiceOption[] = [
  { value: 'never', label: 'Never entered in a civil marriage, legally recognized civil union, or legally recognized domestic partnership (Complete 17.3)' },
  { value: 'married', label: 'Currently in a civil marriage, legally recognized civil union, or legally recognized domestic partnership (Complete 17.1 and 17.3)' },
  { value: 'separated', label: 'Separated (Complete 17.1 and 17.3)' },
  { value: 'annulled', label: 'Annulled (Complete 17.2 and 17.3)' },
  { value: 'divorced', label: 'Divorced/Dissolved (Complete 17.2 and 17.3)' },
  { value: 'widowed', label: 'Widowed (Complete 17.2 and 17.3)' },
];

const DOC_HELP: Help = {
  form: 'If the person is foreign born, provide one type of documentation that he or she possesses and the document number.',
  note: 'Shown because the place of birth is outside the United States. Document numbers are only editable when "Trust this browser" is on.',
};

const spouseFields: Field[] = [
  name('spouseName', 'Full name', { role: 'Spouse or partner', contactFields: ['spouseAddress', 'spousePhone', 'spouseEmail'] }),
  ...otherNamesFields(
    'spouse',
    'Has this person used any other names?',
    'Other names used',
    {
      form:
        'Provide other names used (such as maiden name, names by other marriages, civil marriages, legally recognized civil unions, ' +
        'or legally recognized domestic partnerships, nicknames, etc., and provide dates used for each name).',
      note: 'Answer NO for the form\'s "Not applicable" box.',
    },
  ),
  { kind: 'date', id: 'spouseDob', label: 'Date of birth', precision: 'day', width: 'half' },
  address('spousePob', 'Place of birth', { street: false, zip: false, county: true }),
  ...citizenshipFields('spouse', 'Country(ies) of citizenship:'),
  ...documentFields('spouse', {
    label: 'Type of documentation',
    options: [...CITIZEN_DOCS, ...NONCITIZEN_DOCS],
    showIf: isForeign('spousePob'),
    expiration: true,
    help: DOC_HELP,
  }),
  { kind: 'ssn', id: 'spouseSsn', label: 'U.S. Social Security Number', naLabel: 'Not applicable' },
  {
    kind: 'date',
    id: 'spouseMarriageDate',
    label: 'Date you entered into your civil marriage, civil union, or domestic partnership',
    precision: 'day',
    help: { form: 'Provide date when you entered into your civil marriage, civil union, or domestic partnership. (Month/Day/Year)' },
  },
  address('spouseMarriageLocation', 'Location', {
    street: false,
    zip: false,
    county: true,
    help: { form: 'Provide location. (Provide City and Country if outside the United States; otherwise, provide City or County and State.)' },
  }),
  {
    kind: 'checkboxes',
    id: 'spouseSameAddress',
    label: 'Current address',
    required: false,
    options: [{ value: 'yes', label: 'Use my current address' }],
  },
  address('spouseAddress', 'Current address', {
    showIf: (ctx) => !(Array.isArray(ctx.scope.spouseSameAddress) && ctx.scope.spouseSameAddress.length > 0),
    help: { form: 'Provide current address. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)' },
  }),
  ...apoPair('spouseAddress', 'Does the person have an APO/FPO address?'),
  address('spouseApoLocation', 'Physical location for the APO/FPO address', {
    zip: false,
    showIf: isYes('spouseAddressHasApo'),
    help: {
      form:
        'If you have indicated an APO/FPO address; provide physical location data with street address, base, post, embassy, unit, and country location ' +
        'or home port/fleet headquarter. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code for ports in the United States.)',
    },
  }),
  {
    kind: 'checkboxes',
    id: 'spouseSamePhone',
    label: 'Telephone number',
    required: false,
    options: [{ value: 'yes', label: 'Use my current telephone number' }],
  },
  {
    kind: 'phone',
    id: 'spousePhone',
    label: 'Telephone number',
    naLabel: 'Not applicable',
    showIf: (ctx) => !(Array.isArray(ctx.scope.spouseSamePhone) && ctx.scope.spouseSamePhone.length > 0),
    width: 'half',
  },
  { kind: 'email', id: 'spouseEmail', label: 'E-mail address', naLabel: 'Not applicable', width: 'half' },
  { kind: 'yesno', id: 'spouseSeparated', label: 'Are you separated?' },
  {
    kind: 'date',
    id: 'spouseSeparationDate',
    label: 'Date of separation',
    precision: 'day',
    showIf: isYes('spouseSeparated'),
  },
  address('spouseSeparationRecord', 'If legally separated, location of the record', {
    street: false,
    naLabel: 'Not applicable',
    showIf: isYes('spouseSeparated'),
    help: { form: 'If legally separated, provide the location of the record. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)' },
  }),
];

const formerSpouseFields: Field[] = [
  name('formerName', 'Full name', { role: 'Former spouse or partner', contactFields: ['formerLastAddress', 'formerPhone'] }),
  { kind: 'date', id: 'formerDob', label: 'Date of birth', precision: 'day', width: 'half' },
  address('formerPob', 'Place of birth', { street: false, zip: false }),
  ...citizenshipFields('former', 'Country(ies) of citizenship:'),
  {
    kind: 'date',
    id: 'formerMarriageDate',
    label: 'Date your civil marriage, civil union, or domestic partnership was legally recognized',
    precision: 'day',
  },
  address('formerMarriageLocation', 'Location', {
    street: false,
    zip: false,
    help: { form: 'Provide the location. (Provide City and Country if outside the United States; otherwise, provide City, State and Country.)' },
  }),
  {
    kind: 'radio',
    id: 'formerStatus',
    label: 'Status',
    options: [
      { value: 'divorced', label: 'Divorced/Dissolved' },
      { value: 'widowed', label: 'Widowed' },
      { value: 'annulled', label: 'Annulled' },
    ],
  },
  { kind: 'date', id: 'formerEndDate', label: 'Date divorced/dissolved, annulled or widowed', precision: 'day', width: 'half' },
  address('formerRecord', 'Where the record of divorce/dissolution or annulment is located', {
    street: false,
    showIf: isOneOf('formerStatus', 'divorced', 'annulled'),
    help: { form: 'Provide where the record of divorce/dissolution or annulment is located. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)' },
  }),
  { kind: 'yesno', id: 'formerDeceased', label: 'Is this person deceased?', allowUnknown: true },
  address('formerLastAddress', 'Last known address', {
    showIf: isOneOf('formerDeceased', 'no'),
    naLabel: "I don't know",
    help: {
      form:
        'Provide last known address of the person from whom you are divorced/dissolved or annulled. ' +
        '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)',
    },
  }),
  { kind: 'phone', id: 'formerPhone', label: 'Telephone number', naLabel: "I don't know", showIf: isOneOf('formerDeceased', 'no'), width: 'half' },
];

const cohabitantFields: Field[] = [
  name('cohabName', 'Full name', { role: 'Cohabitant' }),
  ...otherNamesFields('cohab', 'Has your cohabitant used any other names?', 'Other names used', {
    form: 'Provide other names used by your cohabitant (such as maiden name, names by other marriages, etc., and provide dates each name was used).',
    note: 'Answer NO for the form\'s "Not applicable" box.',
  }),
  { kind: 'date', id: 'cohabDob', label: 'Date of birth', precision: 'day', width: 'half' },
  address('cohabPob', 'Place of birth', { street: false, zip: false }),
  ...citizenshipFields('cohab', "Cohabitant's country(ies) of citizenship:"),
  ...documentFields('cohab', {
    label: 'Type of documentation',
    options: [...CITIZEN_DOCS, ...NONCITIZEN_DOCS],
    showIf: isForeign('cohabPob'),
    expiration: true,
    help: {
      form: 'For your foreign born cohabitant, indicate one type of documentation that he or she possesses and the document number.',
      note: DOC_HELP.note,
    },
  }),
  { kind: 'ssn', id: 'cohabSsn', label: "Cohabitant's U.S. Social Security Number", naLabel: 'Not applicable' },
  { kind: 'date', id: 'cohabSince', label: 'Date cohabitation residing with person began', precision: 'day', width: 'half' },
];

export const s17: SectionDef = {
  id: '17',
  title: 'Marital/Relationship Status',
  group: 'Family and contacts',
  help: {
    form:
      'Provide your current marital/relationship status with regard to civil marriage, legally recognized civil union, or legally recognized domestic partnership.',
    note:
      'Your status decides which parts appear: 17.1 for a current spouse or partner (or one you are separated from), 17.2 for former spouses, and 17.3 for a cohabitant, which everyone answers.',
  },
  fields: [
    {
      kind: 'radio',
      id: 'status',
      label: 'Current marital/relationship status',
      options: STATUS,
      help: {
        form:
          'Provide your current marital/relationship status with regard to civil marriage, legally recognized civil union, or legally recognized domestic partnership:',
      },
    },
    {
      kind: 'group',
      id: 'spouse',
      label: '17.1 Current spouse or legally recognized civil union/domestic partner',
      showIf: isOneOf('status', 'married', 'separated'),
      help: {
        form:
          'Complete the following if you selected "currently in a civil marriage," "legally recognized civil union," or "legally recognized domestic partnership" ' +
          'or "Separated." Complete the following about the person with whom you are in a civil marriage, legally recognized civil union, or legally recognized ' +
          'domestic partnership, or the person from whom you are currently separated.',
      },
      fields: spouseFields,
    },
    gate(
      'hasFormerSpouse',
      'Have you ever been divorced/dissolved, annulled, or widowed from a previous civil marriage, legally recognized civil union, or legally recognized domestic partnership?',
      {
        note:
          'Not a separate question on the paper form, which only sends people whose current status is divorced, annulled or widowed to 17.2. ' +
          "If you are married or separated now and have a former spouse or partner, list them in 17.2 as well: DCSA's SF-86 guide says ex-spouses should be listed, and the online form (eApp) asks about them.",
      },
      { showIf: isOneOf('status', 'married', 'separated'), width: 'full' },
    ),
    {
      kind: 'list',
      id: 'formerSpouses',
      label: '17.2 Former spouses or partners',
      itemLabel: 'former spouse or partner',
      showIf: (ctx) => isOneOf('status', 'divorced', 'annulled', 'widowed')(ctx) || (isOneOf('status', 'married', 'separated')(ctx) && isYes('hasFormerSpouse')(ctx)),
      help: {
        form:
          'Complete the following if you selected "divorced/dissolved", "annulled", or "widowed". Provide information about any person from whom you are ' +
          'divorced/dissolved, annulled, or widowed.',
        note: 'Add one entry for each former spouse or partner.',
      },
      summary: (e) => joinSummary(nameText(e.formerName), dateText(e.formerMarriageDate), String(e.formerStatus ?? '')),
      fields: formerSpouseFields,
    },
    gate(
      'hasCohabitant',
      '17.3 Do you presently reside with a person, other than a spouse or legally recognized civil union/domestic partner, with whom you share bonds of affection, obligation, or other commitment?',
      {
        form:
          'Do you presently reside with a person, other than a spouse or legally recognized civil union/domestic partner, with whom you share bonds of affection, ' +
          'obligation, or other commitment, as opposed to a person with whom you live for reasons of convenience (e.g. a roommate)? If so, complete the following. ' +
          'If the person was born outside the U.S., provide citizenship information.',
        note: 'A roommate you live with for convenience does not count.',
      },
      { width: 'full' },
    ),
    {
      kind: 'list',
      id: 'cohabitants',
      label: 'Cohabitants',
      itemLabel: 'cohabitant',
      showIf: isYes('hasCohabitant'),
      help: { form: 'Complete the following if you presently reside with a cohabitant.' },
      summary: (e) => joinSummary(nameText(e.cohabName), dateText(e.cohabSince) && `since ${dateText(e.cohabSince)}`),
      fields: cohabitantFields,
    },
  ],
};
