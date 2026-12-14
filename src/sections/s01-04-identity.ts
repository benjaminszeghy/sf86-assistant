import type { SectionDef } from '../schema/types';
import { address, name } from './common';

export const s01: SectionDef = {
  id: '1',
  title: 'Full Name',
  group: 'Identity',
  help: {
    form:
      'Provide your full name. If you have only initials in your name, provide them and indicate "Initial only". ' +
      'If you do not have a middle name, indicate "No Middle Name". If you are a "Jr.," "Sr.," etc. enter this under Suffix.',
    note: 'Use your legal name exactly as it appears on your identity documents. Other names you have used go in Section 5.',
  },
  fields: [name('fullName', 'Full name', { person: 'self' })],
};

export const s02: SectionDef = {
  id: '2',
  title: 'Date of Birth',
  group: 'Identity',
  help: {
    form: 'Provide your date of birth. (Month/Day/Year)',
    note: 'Your date of birth also sets the "not before your 18th birthday" rule for residence, school and employment history.',
  },
  fields: [{ kind: 'date', id: 'dob', label: 'Date of birth', precision: 'day', allowEst: false }],
};

export const s03: SectionDef = {
  id: '3',
  title: 'Place of Birth',
  group: 'Identity',
  help: {
    form: 'Provide your place of birth. City, County, State, Country (Required).',
    note: 'For a U.S. birthplace give city, county and state. For a birthplace outside the U.S., give city and country and leave state blank. Do not abbreviate city or country names.',
  },
  fields: [address('pob', 'Place of birth', { street: false, zip: false, county: true })],
};

export const s04: SectionDef = {
  id: '4',
  title: 'Social Security Number',
  group: 'Identity',
  help: {
    form:
      'Provide your U.S. Social Security Number. Your Social Security Number (SSN) is needed to identify records unique to you. ' +
      'Although disclosure of your SSN is not mandatory, failure to disclose your SSN may prevent or delay the processing of your background investigation.',
    note: 'SSNs are only editable and saved when "Trust this browser" is on. Otherwise this box stays grayed out and you enter the number directly in e-App.',
  },
  fields: [{ kind: 'ssn', id: 'ssn', label: 'U.S. Social Security Number', naLabel: 'Not applicable' }],
};
