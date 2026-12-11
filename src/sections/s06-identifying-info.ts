import type { ChoiceOption, SectionDef } from '../schema/types';

const opts = (...labels: string[]): ChoiceOption[] => labels.map((l) => ({ value: l, label: l }));

export const s06: SectionDef = {
  id: '6',
  title: 'Your Identifying Information',
  group: 'Identity',
  help: {
    form: 'Provide your identifying information.',
    note: 'Height, weight, hair and eye color and sex as they are now. The color choices match the lists e-App offers.',
  },
  fields: [
    { kind: 'number', id: 'heightFeet', label: 'Height (feet)', width: 'third' },
    { kind: 'number', id: 'heightInches', label: 'Height (inches)', width: 'third' },
    { kind: 'number', id: 'weight', label: 'Weight (in pounds)', width: 'third' },
    {
      kind: 'select',
      id: 'hair',
      label: 'Hair color',
      width: 'half',
      options: opts(
        'Bald', 'Black', 'Blonde or Strawberry', 'Brown', 'Gray or Partially Gray', 'Red or Auburn', 'Sandy', 'White',
        'Blue', 'Green', 'Orange', 'Pink', 'Purple', 'Unspecified or Unknown',
      ),
    },
    {
      kind: 'select',
      id: 'eyes',
      label: 'Eye color',
      width: 'half',
      options: opts('Black', 'Blue', 'Brown', 'Gray', 'Green', 'Hazel', 'Maroon', 'Multicolored', 'Pink', 'Unknown'),
    },
    {
      kind: 'radio',
      id: 'sex',
      label: 'Sex',
      options: [
        { value: 'male', label: 'Male' },
        { value: 'female', label: 'Female' },
      ],
    },
  ],
};
