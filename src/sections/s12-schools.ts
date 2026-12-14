import type { Condition, SectionDef } from '../schema/types';
import { address, isOneOf, isYes, joinSummary, name, placeText, rangeText, withinLastYears } from './common';

const anyGateYes: Condition = (ctx) => isYes('attendedLast10')(ctx) || isYes('degreeOver10')(ctx);

const SCHOOL_TYPES = [
  { value: 'highSchool', label: 'High School' },
  { value: 'vocational', label: 'Vocational/Technical/Trade School' },
  { value: 'college', label: 'College/University/Military College' },
  { value: 'online', label: 'Correspondence/Distance/Extension/Online School' },
];

const DEGREES = [
  { value: 'highSchool', label: 'High School Diploma' },
  { value: 'associates', label: "Associate's" },
  { value: 'bachelors', label: "Bachelor's" },
  { value: 'masters', label: "Master's" },
  { value: 'doctorate', label: 'Doctorate' },
  { value: 'professional', label: 'Professional Degree (e.g. MD, DVM, JD)' },
  { value: 'other', label: 'Other' },
];

const label = (opts: { value: string; label: string }[], v: unknown) => opts.find((o) => o.value === v)?.label;

export const s12: SectionDef = {
  id: '12',
  title: 'Where You Went to School',
  group: 'History',
  lookback: '10 years',
  help: {
    form: 'Do not list education before your 18th birthday, unless to provide a minimum of two years of education history.',
    note:
      'List every school you attended in the last 10 years, plus any school where you earned a degree or diploma more than 10 years ago. ' +
      'Unlike residences and jobs, school history does not have to be continuous.',
  },
  // Schooling need not be continuous, so the timeline is informational only.
  coverage: [
    {
      list: 'schools',
      range: 'dates',
      years: 10,
      label: 'Schools attended',
      informational: true,
      when: (ctx) => ctx.scope.attendedLast10 === 'yes' || ctx.scope.degreeOver10 === 'yes',
    },
  ],
  fields: [
    {
      kind: 'yesno',
      id: 'attendedLast10',
      label: '(a) Have you attended any schools in the last 10 years?',
      width: 'full',
    },
    {
      kind: 'yesno',
      id: 'degreeOver10',
      label: '(b) Have you received a degree or diploma more than 10 years ago?',
      help: { form: 'If NO to 12(a) and 12(b), proceed to Section 13A.' },
      width: 'full',
    },
    {
      kind: 'list',
      id: 'schools',
      label: 'Schools',
      itemLabel: 'school',
      addLabel: 'Add a school',
      showIf: anyGateYes,
      summary: (e) => joinSummary(rangeText(e.dates), String(e.schoolName ?? ''), placeText(e.schoolAddress)),
      fields: [
        { kind: 'daterange', id: 'dates', label: 'Provide the dates of attendance.', precision: 'month' },
        {
          kind: 'radio',
          id: 'schoolType',
          label: 'Select the most appropriate code to describe your school.',
          options: SCHOOL_TYPES,
        },
        { kind: 'text', id: 'schoolName', label: 'Provide the name of the school.' },
        address('schoolAddress', 'Provide the street address of the school.', {
          help: {
            form:
              'Provide the street address of the school. For correspondence/distance/extension/online schools, provide the address where ' +
              'the records are maintained. For assistance determining the school address, refer to http://ope.ed.gov/accreditation/search.aspx ' +
              '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)',
          },
        }),
        { kind: 'yesno', id: 'receivedDegree', label: 'Did you receive a degree/diploma?', width: 'full' },
        {
          kind: 'list',
          id: 'degrees',
          label: 'Provide type of degree(s)/diploma(s) received and date(s) awarded.',
          itemLabel: 'degree/diploma',
          showIf: isYes('receivedDegree'),
          summary: (e) =>
            joinSummary(e.degree === 'other' ? String(e.degreeOther ?? 'Other') : label(DEGREES, e.degree)),
          fields: [
            { kind: 'select', id: 'degree', label: 'Degree/diploma', options: DEGREES, width: 'half' },
            { kind: 'text', id: 'degreeOther', label: 'Other degree/diploma', showIf: isOneOf('degree', 'other'), width: 'half' },
            { kind: 'date', id: 'dateAwarded', label: 'Date awarded', precision: 'month', width: 'half' },
          ],
        },
        {
          kind: 'group',
          id: 'verifier',
          label: 'Person who knew you at the school',
          showIf: withinLastYears('dates', 3),
          help: {
            form:
              'For schools you attended in the last 3 years, list a person who knew you at the school (instructor, student, etc.). ' +
              'Do not list people for education periods completed more than 3 years ago. For correspondence/distance/extension/online ' +
              'schools, list someone who knew you while you received this education.',
            note: 'Needed because you attended this school within the last 3 years.',
          },
          fields: [
            name('verifierName', 'Name', {
              naLabel: "I don't know",
              noSuffix: true,
              role: 'School verifier',
              contactFields: ['verifierAddress', 'verifierPhone', 'verifierEmail'],
            }),
            address('verifierAddress', 'Provide current address for this person (including apartment number).', {
              naLabel: "I don't know",
            }),
            {
              kind: 'phone',
              id: 'verifierPhone',
              label: 'Provide telephone number for this person.',
              timeOfDay: true,
              naLabel: "I don't know",
            },
            { kind: 'email', id: 'verifierEmail', label: 'Provide email address for this person.', naLabel: "I don't know" },
          ],
        },
      ],
    },
  ],
};
