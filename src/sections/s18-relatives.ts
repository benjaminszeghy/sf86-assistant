import type { ChoiceOption, Condition, Field, SectionDef } from '../schema/types';
import { address, and, hasChecked, isForeign, isOneOf, isYes, joinSummary, name, nameText } from './common';
import {
  CITIZEN_DOCS,
  NONCITIZEN_DOCS,
  citizenshipFields,
  documentFields,
  isNonCitizen,
  isUsAddress,
  isUsCitizen,
  or,
} from './s17-marital';

export const RELATIVE_TYPES: ChoiceOption[] = [
  { value: 'mother', label: 'Mother' },
  { value: 'father', label: 'Father' },
  { value: 'stepmother', label: 'Stepmother' },
  { value: 'stepfather', label: 'Stepfather' },
  { value: 'fosterParent', label: 'Foster parent' },
  { value: 'child', label: 'Child (including adopted/foster)' },
  { value: 'stepchild', label: 'Stepchild' },
  { value: 'brother', label: 'Brother' },
  { value: 'sister', label: 'Sister' },
  { value: 'stepbrother', label: 'Stepbrother' },
  { value: 'stepsister', label: 'Stepsister' },
  { value: 'halfBrother', label: 'Half-brother' },
  { value: 'halfSister', label: 'Half-sister' },
  { value: 'fatherInLaw', label: 'Father-in-law' },
  { value: 'motherInLaw', label: 'Mother-in-law' },
  { value: 'guardian', label: 'Guardian' },
];

/** Types the form lists for 18.1 and for the "foreign born and deceased" branch of 18.3. */
const CORE_TYPES = RELATIVE_TYPES.map((t) => t.value).filter(
  (v) => !['fosterParent', 'fatherInLaw', 'motherInLaw', 'guardian'].includes(v),
);

const typeLabel = (v: unknown) => RELATIVE_TYPES.find((t) => t.value === v)?.label ?? '';

const living = isOneOf('deceased', 'no');
const foreignBorn = isForeign('pob');

/** 18.3: U.S. citizen, foreign born, and either deceased (core types) or living with a U.S. or APO/FPO address. */
const needsCitizenDocs: Condition = and(
  isUsCitizen('rel'),
  foreignBorn,
  or(
    and(isOneOf('deceased', 'yes'), isOneOf('type', ...CORE_TYPES)),
    and(living, or(isUsAddress('address'), isYes('addressHasApo'))),
  ),
);
/** 18.4: not a U.S. citizen, U.S. address, not deceased. */
const nonCitizenInUS: Condition = and(isNonCitizen('rel'), living, isUsAddress('address'));
/** 18.5: not a U.S. citizen, foreign address, not deceased. */
const nonCitizenAbroad: Condition = and(isNonCitizen('rel'), living, isForeign('address'));
const nonCitizen = or(nonCitizenInUS, nonCitizenAbroad);

const AFFILIATION =
  'Is this relative affiliated with a foreign government, military, security, defense industry, foreign movement, or intelligence service?';

/** Contact, employer and affiliation questions shared by 18.4 and 18.5. */
const contactFields: Field[] = [
  { kind: 'date', id: 'firstContact', label: 'Approximate date of first contact', precision: 'month', width: 'half' },
  { kind: 'date', id: 'lastContact', label: 'Approximate date of last contact', precision: 'month', naLabel: 'Present', width: 'half' },
  {
    kind: 'checkboxes',
    id: 'contactMethods',
    label: 'Methods of contact (check all that apply)',
    options: [
      { value: 'inPerson', label: 'In person' },
      { value: 'telephone', label: 'Telephone' },
      { value: 'electronic', label: 'Electronic (such as e-mail, texting, chat rooms, etc)' },
      { value: 'written', label: 'Written correspondence' },
      { value: 'other', label: 'Other' },
    ],
  },
  { kind: 'text', id: 'contactMethodsOther', label: 'Explain other method of contact', showIf: hasChecked('contactMethods', 'other') },
  {
    kind: 'radio',
    id: 'contactFrequency',
    label: 'Approximate frequency of contact',
    options: [
      { value: 'daily', label: 'Daily' },
      { value: 'weekly', label: 'Weekly' },
      { value: 'monthly', label: 'Monthly' },
      { value: 'quarterly', label: 'Quarterly' },
      { value: 'annually', label: 'Annually' },
      { value: 'other', label: 'Other (Provide explanation)' },
    ],
  },
  { kind: 'text', id: 'contactFrequencyOther', label: 'Explain other frequency', showIf: isOneOf('contactFrequency', 'other') },
  {
    kind: 'text',
    id: 'employer',
    label: 'Name of current employer (or most recent employer if not currently employed)',
    naLabel: "I don't know",
    help: { form: 'Provide name of current employer, or provide the name of their most recent employer if not currently employed (if known).' },
  },
  address('employerAddress', 'Address of current (or most recent) employer', {
    naLabel: "I don't know",
    help: {
      form:
        'Provide the address of current employer, or provide the address of their most recent employer if not currently employed. ' +
        '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)',
    },
  }),
  { kind: 'yesno', id: 'affiliated', label: AFFILIATION, allowUnknown: true },
  {
    kind: 'textarea',
    id: 'affiliationDescription',
    label: "Describe the relative's relationship with the foreign government, military, security, defense industry, foreign movement, or intelligence service.",
    showIf: isYes('affiliated'),
  },
];

const relativeFields: Field[] = [
  { kind: 'select', id: 'type', label: 'Relative type', options: RELATIVE_TYPES },
  name('name', "Relative's full name", { role: (e) => typeLabel(e.type) || 'Relative', contactFields: ['address'] }),
  {
    kind: 'radio',
    id: 'maidenStatus',
    label: "If mother, provide your mother's maiden name.",
    showIf: isOneOf('type', 'mother'),
    options: [
      { value: 'provide', label: 'Provide maiden name' },
      { value: 'same', label: 'Same as listed' },
      { value: 'unknown', label: "I don't know" },
    ],
  },
  name('maidenName', "Mother's maiden name", { person: 'alias', showIf: and(isOneOf('type', 'mother'), isOneOf('maidenStatus', 'provide')) }),
  { kind: 'yesno', id: 'hasOtherNames', label: 'Has this relative used any other names?' },
  {
    kind: 'list',
    id: 'otherNames',
    label: 'Other names used',
    itemLabel: 'other name',
    showIf: isYes('hasOtherNames'),
    help: {
      form:
        'Provide other names used and the period of time that your relative used them (such as maiden, name by a former marriage, former name, alias, or nickname).',
    },
    summary: (e) => nameText(e.otherName),
    fields: [
      name('otherName', 'Other name', { person: 'alias' }),
      { kind: 'daterange', id: 'otherNameDates', label: 'Dates used', precision: 'month' },
      { kind: 'yesno', id: 'otherNameMaiden', label: 'Maiden name?' },
      { kind: 'text', id: 'otherNameReason', label: 'Provide the reason(s) why the name changed.' },
    ],
  },
  { kind: 'date', id: 'dob', label: "Relative's date of birth", precision: 'day', width: 'half' },
  address('pob', "Relative's place of birth", { street: false, zip: false }),
  ...citizenshipFields('rel', "Relative's country(ies) of citizenship:"),
  { kind: 'yesno', id: 'deceased', label: 'Is your relative deceased?' },
  {
    kind: 'group',
    id: 'currentAddressGroup',
    label: '18.2 Current address',
    showIf: living,
    help: { note: 'Asked for every relative who is not deceased.' },
    fields: [
      address('address', "Relative's current address", {
        help: { form: "Provide your relative's current address. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)" },
      }),
      { kind: 'yesno', id: 'addressHasApo', label: 'Does this relative have an APO/FPO address?', allowUnknown: true },
      address('addressApo', "Relative's APO/FPO address", { apoOnly: true, showIf: isYes('addressHasApo') }),
    ],
  },
  {
    kind: 'group',
    id: 'citizenDocsGroup',
    label: '18.3 Citizenship documentation',
    showIf: needsCitizenDocs,
    help: {
      form:
        'Complete the following if the relative listed is your Mother, Father, Stepmother, Stepfather, Child (including adopted/foster), Stepchild, Brother, ' +
        'Sister, Stepbrother, Stepsister, Half-brother, Half-sister and is a U.S. Citizen, foreign born and is deceased. OR Complete the following if the ' +
        'relative listed is your Mother, Father, Stepmother, Stepfather, Foster parent, Child (including adopted/foster), Stepchild, Brother, Sister, ' +
        'Stepbrother, Stepsister, Half-brother, Half-sister, Father-in-law, Mother-in-law, Guardian and is a U.S. Citizen, foreign born and has a U.S. or APO/FPO address.',
      note: 'Shown because this relative is a U.S. citizen born outside the United States.',
    },
    fields: [
      ...documentFields('cit', {
        label: 'Provide one type of citizenship documentation',
        options: CITIZEN_DOCS,
        showIf: needsCitizenDocs,
      }),
      {
        kind: 'text',
        id: 'courtName',
        label: 'Name of the court that issued the Certificate of Naturalization',
        showIf: and(needsCitizenDocs, isOneOf('citDocType', 'natAlienReg', 'natI551', 'natCert')),
      },
      address('courtAddress', 'Address of the court that issued the Certificate of Naturalization', {
        showIf: and(needsCitizenDocs, isOneOf('citDocType', 'natAlienReg', 'natI551', 'natCert')),
      }),
    ],
  },
  {
    kind: 'group',
    id: 'nonCitizenUsGroup',
    label: '18.4 Documentation supporting U.S. residence',
    showIf: nonCitizenInUS,
    help: {
      form:
        'Complete the following if the relative listed is your Mother, Father, Stepmother, Stepfather, Foster parent, Child (including adopted/foster), ' +
        'Stepchild, Brother, Sister, Stepbrother, Stepsister, Half-brother, Half-sister, Father-in-law, Mother-in-law, Guardian and is not a U.S. Citizen, ' +
        'has a U.S. address and is not deceased.',
      note: 'Shown because this relative is not a U.S. citizen and lives in the United States.',
    },
    fields: documentFields('res', {
      label: 'Type of documentation he or she possesses to support U.S. residence',
      options: NONCITIZEN_DOCS,
      showIf: nonCitizenInUS,
      expiration: true,
    }),
  },
  {
    kind: 'group',
    id: 'contactGroup',
    label: 'Contact with this relative',
    showIf: nonCitizen,
    help: {
      form:
        '18.5 Complete the following if the relative listed is your Mother, Father, Stepmother, Stepfather, Foster parent, Child (including adopted/foster), ' +
        'Stepchild, Brother, Sister, Stepbrother, Stepsister, Half-brother, Half-sister, Father-in-law, Mother-in-law, Guardian and is not a U.S. Citizen, ' +
        'has a foreign address and is not deceased.',
      note: 'The form asks these contact questions for every living relative who is not a U.S. citizen (18.4 for a U.S. address, 18.5 for a foreign address).',
    },
    fields: contactFields,
  },
];

export const s18: SectionDef = {
  id: '18',
  title: 'Relatives',
  group: 'Family and contacts',
  help: {
    form:
      'Select each type of relative applicable to you, regardless if they are living or deceased. ' +
      '(An opportunity will be provided to list multiple relatives for each type.) Check all that apply.',
    note:
      'Check every type that applies, then add one entry per relative. Extra questions appear automatically for relatives born abroad, ' +
      'relatives who are not U.S. citizens, and relatives living outside the United States.',
  },
  fields: [
    {
      kind: 'checkboxes',
      id: 'relativeTypes',
      label: 'Types of relatives applicable to you (check all that apply)',
      options: RELATIVE_TYPES,
    },
    {
      kind: 'list',
      id: 'relatives',
      label: 'Relatives',
      itemLabel: 'relative',
      addLabel: 'Add a relative',
      help: {
        form:
          '18.1 Complete the following if the relative listed is your Mother, Father, Stepmother, Stepfather, Child (including adopted/foster), Stepchild, ' +
          'Brother, Sister, Stepbrother, Stepsister, Half-brother, Half-sister.',
      },
      summary: (e) => joinSummary(typeLabel(e.type), nameText(e.name), e.deceased === 'yes' ? 'Deceased' : ''),
      fields: relativeFields,
    },
  ],
};
