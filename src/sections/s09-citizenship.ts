import type { Field, SectionDef } from '../schema/types';
import { address, and, isOneOf, isYes, name } from './common';

const status = (v: string) => isOneOf('status', v);
const abroad = status('birthAbroad');
const naturalized = status('naturalized');
const derived = status('derived');
const alien = status('notCitizen');

const day = (id: string, label: string, showIf = abroad, extra: Partial<Field> = {}): Field =>
  ({ kind: 'date', id, label, precision: 'day', showIf, width: 'half', ...extra }) as Field;

/** "#1 Country, #2 Country": repeatable list of countries of (prior) citizenship. */
const countries = (id: string, label: string, showIf: typeof abroad): Field => ({
  kind: 'list',
  id,
  label,
  itemLabel: 'country',
  addLabel: 'Add a country',
  showIf,
  summary: (e) => String(e.country ?? ''),
  fields: [{ kind: 'country', id: 'country', label: 'Country' }],
});

export const s09: SectionDef = {
  id: '9',
  title: 'Citizenship',
  group: 'Identity',
  help: {
    form: 'Select the box that reflects your current citizenship status.',
    note: 'Pick one status. Each status except birth in the U.S. asks for the document that proves it, so keep that document at hand.',
  },
  fields: [
    {
      kind: 'radio',
      id: 'status',
      label: 'Select the box that reflects your current citizenship status.',
      options: [
        { value: 'birthUS', label: 'I am a U.S. citizen or national by birth in the U.S. or U.S. territory/commonwealth.' },
        { value: 'birthAbroad', label: 'I am a U.S. citizen or national by birth, born to U.S. parent(s), in a foreign country. (Complete 9.1)' },
        { value: 'naturalized', label: 'I am a naturalized U.S. citizen. (Complete 9.2)' },
        { value: 'derived', label: 'I am a derived U.S. citizen. (Complete 9.3)' },
        { value: 'notCitizen', label: 'I am not a U.S. citizen. (Complete 9.4)' },
      ],
    },

    /* ---------- 9.1 born abroad to U.S. parent(s) ---------- */
    {
      kind: 'group',
      id: 'g91',
      label: '9.1 U.S. citizen or national born abroad',
      showIf: abroad,
      help: {
        form: 'Complete the following if you answered that you are a U.S. citizen or national by birth, born to U.S. parent(s) in a foreign country.',
      },
      fields: [
        {
          kind: 'radio',
          id: 'abroadDocType',
          label: 'Provide type of documentation of U.S. citizen born abroad.',
          options: [
            { value: 'FS240', label: 'FS 240' },
            { value: 'DS1350', label: 'DS 1350' },
            { value: 'FS545', label: 'FS 545' },
            { value: 'other', label: 'Other (Provide explanation)' },
          ],
          help: {
            note: 'FS 240 is the Consular Report of Birth Abroad, DS 1350 the Certification of Report of Birth, FS 545 the older Certification of Birth Abroad.',
          },
        },
        { kind: 'text', id: 'abroadDocTypeOther', label: 'Provide explanation', showIf: and(abroad, isOneOf('abroadDocType', 'other')) },
        { kind: 'text', id: 'abroadDocNumber', label: 'Provide document number for U.S. citizen born abroad.', sensitive: true, width: 'half' },
        day('abroadDocDate', 'Provide the date the document was issued. (Month/Day/Year)'),
        address('abroadDocPlace', 'Provide the place of issuance.', {
          street: false,
          zip: false,
          help: { form: 'Provide the place of issuance. (Provide City and Country if outside the United States; otherwise, provide City and State.)' },
        }),
        name('abroadDocName', 'Provide the name in which document was issued.', { person: 'self' }),
        {
          kind: 'text',
          id: 'abroadCertNumber',
          label: 'Provide your Certificate of Citizenship number.',
          sensitive: true,
          required: false,
          width: 'half',
          help: { note: 'Only if you also have a Certificate of Citizenship (N-560 or N-561).' },
        },
        day('abroadCertDate', 'Provide the date the certificate was issued. (Month/Day/Year)', abroad, { required: false }),
        name('abroadCertName', 'Provide the name in which the certificate was issued.', { required: false, person: 'self' }),
        { kind: 'yesno', id: 'militaryBirth', label: 'Were you born on a U.S. military installation?' },
        { kind: 'text', id: 'militaryBase', label: 'Provide the name of the base.', showIf: and(abroad, isYes('militaryBirth')) },
      ],
    },

    /* ---------- 9.2 naturalized ---------- */
    {
      kind: 'group',
      id: 'g92',
      label: '9.2 Naturalized U.S. citizen',
      showIf: naturalized,
      help: { form: 'Complete the following if you answered that you are a naturalized U.S. citizen.' },
      fields: [
        { kind: 'text', id: 'natCertNumber', label: 'Provide your Certificate of Naturalization number (N550 or N570).', sensitive: true, width: 'half' },
        day('natCertDate', 'Provide the date the Certificate of Naturalization was issued. (Month/Day/Year)', naturalized),
        { kind: 'text', id: 'natCourtName', label: 'Provide the name of the court that issued the Certificate of Naturalization.' },
        address('natCourtAddress', 'Provide the address of the court that issued the Certificate of Naturalization.'),
        name('natCertName', 'Provide the name in which the Certificate of Naturalization was issued.', { person: 'self' }),
        day('natEntryDate', 'Provide the date of entry into the U.S. (Month/Day/Year)', naturalized),
        address('natEntryPlace', 'Provide the location of entry into the U.S.', { street: false, zip: false }),
        countries('natPriorCountries', 'Provide country(ies) of prior citizenship.', naturalized),
        { kind: 'yesno', id: 'natHasAlienNumber', label: 'Do/did you have a U.S. alien registration number?' },
        {
          kind: 'text',
          id: 'natAlienNumber',
          label: 'Provide your U.S. alien registration number',
          sensitive: true,
          showIf: and(naturalized, isYes('natHasAlienNumber')),
          help: { form: 'Provide your U.S. alien registration number on Certificate of Naturalization USCIS, CIS, or INS registration, I-551, I-766.' },
        },
        {
          kind: 'radio',
          id: 'natBasis',
          label: 'Provide the basis of naturalization.',
          options: [
            { value: 'own', label: 'Based on my own individual naturalization application' },
            { value: 'other', label: 'Other (Provide explanation)' },
          ],
        },
        { kind: 'text', id: 'natBasisOther', label: 'Provide explanation', showIf: and(naturalized, isOneOf('natBasis', 'other')) },
      ],
    },

    /* ---------- 9.3 derived ---------- */
    {
      kind: 'group',
      id: 'g93',
      label: '9.3 Derived U.S. citizen',
      showIf: derived,
      help: {
        form: 'Complete the following if you answered that you are a derived U.S. citizen.',
        note: 'Give the numbers for the documents you have. Leave a number blank if you never had that document.',
      },
      fields: [
        {
          kind: 'text',
          id: 'derAlienNumber',
          label: 'Provide your alien registration number (on Certificate of Citizenship — utilize USCIS, CIS or INS registration number)',
          sensitive: true,
          required: false,
        },
        { kind: 'text', id: 'derPrCardNumber', label: 'Provide your Permanent Resident Card number (I-551)', sensitive: true, required: false, width: 'half' },
        { kind: 'text', id: 'derCertNumber', label: 'Provide your Certificate of Citizenship number (N560 or N561)', sensitive: true, required: false, width: 'half' },
        name('derDocName', 'Provide the name in which the document was issued.', { person: 'self' }),
        day('derDocDate', 'Provide the date document was issued (Month/Day/Year)', derived),
        {
          kind: 'radio',
          id: 'derBasis',
          label: 'Provide the basis of derived citizenship.',
          options: [
            { value: 'parent', label: 'By operation of law through my U.S. citizen parent' },
            { value: 'other', label: 'Other (Provide explanation)' },
          ],
        },
        { kind: 'text', id: 'derBasisOther', label: 'Provide explanation', showIf: and(derived, isOneOf('derBasis', 'other')) },
      ],
    },

    /* ---------- 9.4 not a U.S. citizen ---------- */
    {
      kind: 'group',
      id: 'g94',
      label: '9.4 Not a U.S. citizen',
      showIf: alien,
      help: { form: 'Complete the following if you answered that you are not a U.S. citizen.' },
      fields: [
        { kind: 'text', id: 'alienResidenceStatus', label: 'Provide your residence status.' },
        day('alienEntryDate', 'Provide your date of entry in the U.S. (Month/Day/Year)', alien),
        address('alienEntryPlace', 'Provide your place of entry in the U.S.', { street: false, zip: false }),
        countries('alienCountries', 'Provide country(ies) of citizenship.', alien),
        { kind: 'text', id: 'alienNumber', label: 'Provide your alien registration number (I-551, I-766)', sensitive: true, width: 'half' },
        day('alienNumberExpiration', 'Provide document expiration date (I-766 ONLY) (Month/Day/Year)', alien, {
          naLabel: 'Not applicable',
          help: { note: 'Only for an Employment Authorization Document (I-766). Tick "Not applicable" for an I-551.' },
        }),
        {
          kind: 'radio',
          id: 'alienDocType',
          label: 'Provide type of document issued. (I-94, U.S. Visa - red foil number, I-20, DS-2019, etc.)',
          options: [
            { value: 'I94', label: 'I-94' },
            { value: 'visa', label: 'U.S. Visa (red foil number)' },
            { value: 'I20', label: 'I-20' },
            { value: 'DS2019', label: 'DS-2019' },
            { value: 'other', label: 'Other (Provide explanation)' },
          ],
        },
        { kind: 'text', id: 'alienDocTypeOther', label: 'Provide explanation', showIf: and(alien, isOneOf('alienDocType', 'other')) },
        { kind: 'text', id: 'alienDocNumber', label: 'Provide document number.', sensitive: true, width: 'half' },
        day('alienDocExpiration', 'Provide document expiration date. (Month/Day/Year)', alien),
        day('alienDocIssued', 'Provide the date document was issued (Month/Day/Year)', alien),
        name('alienDocName', 'Provide the name in which the document was issued.', { person: 'self' }),
      ],
    },
  ],
};
