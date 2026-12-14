import type { SectionDef } from '../schema/types';
import { address, gate, hasChecked, isOneOf, isYes, joinSummary, name, nameText } from './common';

const FOREIGN_NATIONAL = 'A foreign national is defined as any person who is not a citizen or national of the U.S.';

const QUESTION =
  'Do you have, or have you had, close and/or continuing contact with a foreign national within the last seven (7) years with whom you, ' +
  'or your spouse, or legally recognized civil union/domestic partner, or cohabitant are bound by affection, influence, common interests, ' +
  'and/or obligation? Include associates as well as relatives, not previously listed in Section 18.';

export const s19: SectionDef = {
  id: '19',
  title: 'Foreign Contacts',
  group: 'Family and contacts',
  lookback: '7 years',
  help: {
    form: `${QUESTION}\n\n${FOREIGN_NATIONAL}`,
    note:
      'Relatives already listed in Section 18 do not go here. Think of friends, coworkers, classmates, in-laws of in-laws and others outside the U.S. ' +
      'or without U.S. citizenship you have kept in touch with over the last 7 years. Answer "I don\'t know" wherever the form allows it rather than guessing.',
  },
  fields: [
    gate('hasContacts', QUESTION, { form: `${QUESTION}\n\n${FOREIGN_NATIONAL}` }, { width: 'full' }),
    {
      kind: 'list',
      id: 'contacts',
      label: 'Foreign contacts',
      itemLabel: 'foreign contact',
      addLabel: 'Add a foreign contact',
      showIf: isYes('hasContacts'),
      help: { form: "Complete the following if you responded 'Yes' to have, or have had, close and/or continuing contact with a foreign national." },
      summary: (e) =>
        joinSummary(
          nameText(e.name) || (e['name:na'] ? String(e.nameUnknown ?? 'Name unknown') : ''),
          String(e.citizenship1 ?? '') || undefined,
        ),
      fields: [
        name('name', 'Full name of the foreign national, if known', { naLabel: "I don't know", role: 'Foreign contact', contactFields: ['address'] }),
        {
          kind: 'text',
          id: 'nameUnknown',
          label: 'Explanation if name is unknown',
          showIf: (ctx) => !!ctx.scope['name:na'],
        },
        { kind: 'date', id: 'firstContact', label: 'Approximate date of first contact', precision: 'month', width: 'half' },
        { kind: 'date', id: 'lastContact', label: 'Approximate date of last contact', precision: 'month', width: 'half' },
        {
          kind: 'checkboxes',
          id: 'methods',
          label: 'Methods of contact (check all that apply)',
          options: [
            { value: 'inPerson', label: 'In person' },
            { value: 'telephone', label: 'Telephone' },
            { value: 'electronic', label: 'Electronic (such as e-mail, texting, chat rooms, etc)' },
            { value: 'written', label: 'Written correspondence' },
            { value: 'other', label: 'Other (Provide explanation)' },
          ],
        },
        { kind: 'text', id: 'methodsOther', label: 'Explain other method of contact', showIf: hasChecked('methods', 'other') },
        {
          kind: 'radio',
          id: 'frequency',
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
        { kind: 'text', id: 'frequencyOther', label: 'Explain other frequency', showIf: isOneOf('frequency', 'other') },
        {
          kind: 'checkboxes',
          id: 'relationship',
          label: 'Nature of relationship (check all that apply)',
          options: [
            { value: 'professional', label: 'Professional or Business' },
            { value: 'personal', label: 'Personal (such as family ties, friendship, affection, common interests, etc)' },
            { value: 'obligation', label: 'Obligation (Provide explanation)' },
            { value: 'other', label: 'Other (Provide explanation)' },
          ],
        },
        { kind: 'text', id: 'obligationExplain', label: 'Explain the obligation', showIf: hasChecked('relationship', 'obligation') },
        { kind: 'text', id: 'relationshipOther', label: 'Explain other relationship', showIf: hasChecked('relationship', 'other') },
        { kind: 'yesno', id: 'hasOtherNames', label: 'Has this person used other names or nicknames?' },
        {
          kind: 'list',
          id: 'otherNames',
          label: 'Other names and/or nicknames',
          itemLabel: 'other name',
          showIf: isYes('hasOtherNames'),
          help: { form: 'Provide other names and/or nicknames, as appropriate.' },
          summary: (e) => nameText(e.otherName),
          fields: [name('otherName', 'Other name or nickname', { person: 'alias' })],
        },
        { kind: 'date', id: 'dob', label: 'Date of birth', precision: 'day', naLabel: "I don't know", width: 'half' },
        address('pob', 'Place of birth', {
          street: false,
          zip: false,
          naLabel: "I don't know",
          help: { form: 'Provide place of birth. City, Country (If country unknown, requires explanation)' },
        }),
        address('address', 'Current address', {
          naLabel: "I don't know",
          help: { form: 'Provide current address. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)' },
        }),
        { kind: 'yesno', id: 'hasApo', label: 'Does this person have an APO/FPO address?', allowUnknown: true },
        address('apo', "Foreign national's APO/FPO address", { apoOnly: true, showIf: isYes('hasApo') }),
        { kind: 'country', id: 'citizenship1', label: 'Country(ies) of citizenship: Country #1', width: 'half' },
        { kind: 'country', id: 'citizenship2', label: 'Country #2', required: false, width: 'half' },
        {
          kind: 'text',
          id: 'employer',
          label: "Name of the foreign national's current employer (or most recent employer if not currently employed)",
          naLabel: "I don't know",
        },
        address('employerAddress', "Address of the foreign national's current (or most recent) employer", {
          naLabel: "I don't know",
          help: {
            form:
              "Provide the address of the foreign national's current employer, or provide the address of their most recent employer if not currently employed. " +
              '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)',
          },
        }),
        {
          kind: 'yesno',
          id: 'affiliated',
          label: 'Is this foreign national affiliated with a foreign government, military, security, defense industry, or intelligence service?',
          allowUnknown: true,
        },
        {
          kind: 'textarea',
          id: 'affiliationDescription',
          label: "Describe the contact's relationship with the foreign government, military, security, defense industry, or intelligence service.",
          showIf: isYes('affiliated'),
        },
      ],
    },
  ],
};
