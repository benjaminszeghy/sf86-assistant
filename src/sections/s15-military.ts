import type { SectionDef } from '../schema/types';
import { address, gate, isOneOf, isYes, joinSummary, name, nameText, rangeText } from './common';

const BRANCHES = [
  { value: 'army', label: 'Army' },
  { value: 'armyGuard', label: 'Army National Guard' },
  { value: 'navy', label: 'Navy' },
  { value: 'airForce', label: 'Air Force' },
  { value: 'airGuard', label: 'Air National Guard' },
  { value: 'marines', label: 'Marine Corps' },
  { value: 'coastGuard', label: 'Coast Guard' },
];

const DISCHARGES = [
  { value: 'honorable', label: 'Honorable' },
  { value: 'general', label: 'General' },
  { value: 'otherThanHonorable', label: 'Under Other than Honorable Conditions' },
  { value: 'badConduct', label: 'Bad Conduct' },
  { value: 'dishonorable', label: 'Dishonorable' },
  { value: 'other', label: 'Other (provide type)' },
];

const ORGANIZATIONS = [
  { value: 'military', label: 'Military (Specify Army, Navy, Air Force, Marines, etc.)' },
  { value: 'intelligence', label: 'Intelligence Service' },
  { value: 'diplomatic', label: 'Diplomatic Service' },
  { value: 'security', label: 'Security Forces' },
  { value: 'militia', label: 'Militia' },
  { value: 'defense', label: 'Other Defense Forces' },
  { value: 'agency', label: 'Other Government Agency' },
];

const labelOf = (opts: { value: string; label: string }[], v: unknown) => opts.find((o) => o.value === v)?.label;
const isDischarged = isYes('discharged');

const SERVED_HELP =
  'served, as a civilian or military member in a foreign country\'s military, intelligence, diplomatic, security forces, militia, other defense force, or government agency?';

export const s15: SectionDef = {
  id: '15',
  title: 'Military History',
  group: 'History',
  lookback: 'Ever',
  fields: [
    /* ---------- 15.1 ---------- */
    gate('servedUS', 'Have you EVER served in the U.S. Military?', { form: 'If NO, proceed to Section 15.2.' }, { width: 'full' }),
    {
      kind: 'list',
      id: 'service',
      label: '15.1 U.S. military service',
      itemLabel: 'period of service',
      showIf: isYes('servedUS'),
      help: { form: "Complete the following if you responded 'Yes' to having served in the U.S. Military." },
      summary: (e) => joinSummary(rangeText(e.dates), labelOf(BRANCHES, e.branch)),
      fields: [
        { kind: 'radio', id: 'branch', label: 'Provide the branch of service you served in.', options: BRANCHES },
        {
          kind: 'state',
          id: 'guardState',
          label: 'State of service, if National Guard',
          showIf: isOneOf('branch', 'armyGuard', 'airGuard'),
          width: 'half',
        },
        {
          kind: 'radio',
          id: 'status',
          label: 'Provide your status',
          options: [
            { value: 'activeDuty', label: 'Active Duty' },
            { value: 'activeReserve', label: 'Active Reserve' },
            { value: 'inactiveReserve', label: 'Inactive Reserve' },
          ],
        },
        {
          kind: 'radio',
          id: 'rank',
          label: 'Officer or enlisted',
          options: [
            { value: 'officer', label: 'Officer' },
            { value: 'enlisted', label: 'Enlisted' },
            { value: 'na', label: 'Not Applicable' },
          ],
        },
        {
          kind: 'text',
          id: 'serviceNumber',
          label: 'Provide your service number.',
          sensitive: true,
          width: 'half',
          help: { note: 'For many people this is the same as their SSN, so it is treated as a sensitive number.' },
        },
        { kind: 'daterange', id: 'dates', label: 'Provide your dates of service.', precision: 'month' },
        {
          kind: 'yesno',
          id: 'discharged',
          label: 'Were you discharged from this instance of U.S. military service, to include Reserves, or National Guard?',
          width: 'full',
        },
        { kind: 'radio', id: 'dischargeType', label: 'Provide the type of discharge you received:', options: DISCHARGES, showIf: isDischarged },
        {
          kind: 'text',
          id: 'dischargeTypeOther',
          label: 'Other type of discharge',
          showIf: (ctx) => isDischarged(ctx) && isOneOf('dischargeType', 'other')(ctx),
        },
        { kind: 'date', id: 'dischargeDate', label: 'Provide the date of discharge listed', precision: 'month', showIf: isDischarged, width: 'half' },
        {
          kind: 'textarea',
          id: 'dischargeReason',
          label: 'Provide the reason(s) for the discharge, if discharge is other than Honorable',
          showIf: (ctx) => isDischarged(ctx) && !!ctx.scope.dischargeType && ctx.scope.dischargeType !== 'honorable',
        },
      ],
    },

    /* ---------- 15.2 ---------- */
    gate(
      'disciplined',
      "In the last seven (7) years, have you been subject to court martial or other disciplinary procedure under the Uniform Code of Military Justice (UCMJ), such as Article 15, Captain's Mast, Article 135 Court of Inquiry, etc?",
      { form: 'If NO, proceed to Section 15.3.' },
      { width: 'full' },
    ),
    {
      kind: 'list',
      id: 'procedures',
      label: '15.2 Disciplinary procedures',
      itemLabel: 'disciplinary procedure',
      showIf: isYes('disciplined'),
      help: {
        form:
          "Complete the following if you responded 'Yes' to In the last seven (7) years, have you been subject to court martial or other " +
          "disciplinary procedure under the Uniform Code of Military Justice (UCMJ), such as Article 15, Captain's Mast, Article 135 Court of Inquiry, etc.",
      },
      summary: (e) => joinSummary((e.date as { value?: string } | undefined)?.value, String(e.procedure ?? '')),
      fields: [
        { kind: 'date', id: 'date', label: 'Provide the date of the court martial or other disciplinary procedure.', precision: 'month', width: 'half' },
        {
          kind: 'textarea',
          id: 'offenses',
          label: 'Provide a description of the Uniform Code of Military Justice (UCMJ) offense(s) for which you were charged.',
        },
        {
          kind: 'text',
          id: 'procedure',
          label: "Provide the name of the disciplinary procedure, such as Court Martial, Article 15, Captain's Mast, Article 135 Court of Inquiry, etc.",
        },
        {
          kind: 'textarea',
          id: 'authority',
          label:
            'Provide the description of the military court or other authority in which you were charged (title of court or convening authority, ' +
            'address, to include city and state or country if overseas).',
        },
        {
          kind: 'textarea',
          id: 'outcome',
          label:
            'Provide the description of the final outcome of the disciplinary procedure, such as found guilty, found not guilty, fine, ' +
            'reduction in rank, imprisonment, etc.',
        },
      ],
    },

    /* ---------- 15.3 ---------- */
    gate(
      'foreignService',
      "Have you EVER served, as a civilian or military member in a foreign country's military, intelligence, diplomatic, security forces, militia, other defense force, or government agency?",
      { form: 'Have you EVER ' + SERVED_HELP + ' (If NO, proceed to Section 16)' },
      { width: 'full' },
    ),
    {
      kind: 'list',
      id: 'foreign',
      label: '15.3 Foreign service',
      itemLabel: 'foreign service',
      showIf: isYes('foreignService'),
      help: { form: "Complete the following if you responded 'Yes' to having EVER " + SERVED_HELP.replace(/\?$/, '.') },
      summary: (e) => joinSummary(rangeText(e.dates), String(e.orgName ?? ''), String(e.country ?? '')),
      fields: [
        { kind: 'radio', id: 'organization', label: 'During your foreign service, which organization were you serving under?', options: ORGANIZATIONS },
        { kind: 'text', id: 'organizationSpecify', label: 'Specify', showIf: isOneOf('organization', 'military', 'agency') },
        { kind: 'text', id: 'orgName', label: 'Provide the name of the foreign organization.', width: 'half' },
        { kind: 'country', id: 'country', label: 'Provide the name of the country.', width: 'half' },
        { kind: 'daterange', id: 'dates', label: 'Provide your period of service.', precision: 'month' },
        { kind: 'text', id: 'highestRank', label: 'Provide the highest position/rank held.', width: 'half' },
        { kind: 'text', id: 'division', label: 'Provide division/department/office in which you served.', width: 'half' },
        { kind: 'textarea', id: 'circumstances', label: 'Provide a description of the circumstances of your association with this organization.' },
        { kind: 'textarea', id: 'reasonLeft', label: 'Provide a description of the reason for leaving this service.' },
        {
          kind: 'yesno',
          id: 'maintainsContact',
          label: 'Do you maintain contact with current or former associates, colleagues, or acquaintances from your service in this organization?',
          width: 'full',
        },
        {
          kind: 'list',
          id: 'contacts',
          label: 'Contacts from this service',
          itemLabel: 'contact',
          showIf: isYes('maintainsContact'),
          summary: (e) => joinSummary(nameText(e.name), String(e.title ?? '')),
          fields: [
            name('name', "Provide the contact's full name.", { role: 'Foreign military contact', contactFields: ['address'] }),
            address('address', "Provide the contact's address.", {
              help: { form: '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)' },
            }),
            { kind: 'text', id: 'title', label: "Provide the contact's official title.", width: 'half' },
            { kind: 'text', id: 'frequency', label: 'Provide the frequency of contact.', width: 'half' },
            { kind: 'daterange', id: 'association', label: 'Provide the length of your association with the contact.', precision: 'month' },
          ],
        },
      ],
    },
  ],
};
