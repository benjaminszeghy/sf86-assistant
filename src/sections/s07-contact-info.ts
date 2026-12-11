import type { SectionDef } from '../schema/types';

export const s07: SectionDef = {
  id: '7',
  title: 'Your Contact Information',
  group: 'Identity',
  help: {
    form:
      'Provide your contact information. Email addresses may be used as a contact method, and identify subject in records.\n\n' +
      'Provide three contact numbers. At least one telephone number is required. Additional numbers provided may assist in the ' +
      'completion of your background investigation.',
    note: 'Give at least one phone number. Mark each number as a day or night number (or both), and tick International or DSN for numbers outside the U.S. phone system.',
  },
  fields: [
    { kind: 'email', id: 'homeEmail', label: 'Home e-mail address', required: false, width: 'half' },
    { kind: 'email', id: 'workEmail', label: 'Work e-mail address', required: false, width: 'half' },
    {
      kind: 'group',
      id: 'phones',
      label: 'Telephone numbers',
      help: { form: 'Provide three contact numbers. At least one telephone number is required.' },
      requireAny: 'Provide at least one telephone number.',
      fields: [
        { kind: 'phone', id: 'homePhone', label: 'Home telephone number', timeOfDay: true, width: 'third' },
        { kind: 'phone', id: 'workPhone', label: 'Work telephone number', timeOfDay: true, width: 'third' },
        { kind: 'phone', id: 'mobilePhone', label: 'Mobile/Cell telephone number', timeOfDay: true, width: 'third' },
      ],
    },
  ],
};
