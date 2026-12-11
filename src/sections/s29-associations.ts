import type { Field, ListField, SectionDef } from '../schema/types';
import { gate, isYes, joinSummary, rangeText } from './common';
import { formAddress } from './s25-29-kit';

function orgFields(contributionsLabel: string): Field[] {
  return [
    { kind: 'text', id: 'orgName', label: 'Provide the full name of the organization', width: 'full' },
    formAddress('orgAddress', 'Provide the address/location of the organization'),
    { kind: 'daterange', id: 'dates', label: 'Provide the dates of your involvement with the organization', precision: 'month' },
    { kind: 'textarea', id: 'positions', label: 'Provide all positions held in the organization, if any', naLabel: 'No positions held' },
    { kind: 'textarea', id: 'contributions', label: contributionsLabel, naLabel: 'No contributions made' },
    {
      kind: 'textarea',
      id: 'involvement',
      label: 'Provide a description of the nature of and reasons for your involvement with the organization',
    },
  ];
}

function orgList(id: string, gateId: string, completeText: string, contributionsLabel: string): ListField {
  return {
    kind: 'list',
    id,
    label: 'Organizations',
    itemLabel: 'organization',
    addLabel: 'Add an organization',
    showIf: isYes(gateId),
    help: { form: completeText },
    summary: (e) => joinSummary(e.orgName as string, rangeText(e.dates)),
    fields: orgFields(contributionsLabel),
  };
}

function activityList(id: string, gateId: string, completeText: string, describe: string, datesLabel: string): ListField {
  return {
    kind: 'list',
    id,
    label: 'Activities',
    itemLabel: 'activity',
    addLabel: 'Add an activity',
    showIf: isYes(gateId),
    help: { form: completeText },
    summary: (e) => joinSummary(rangeText(e.dates)),
    fields: [
      { kind: 'daterange', id: 'dates', label: datesLabel, precision: 'month' },
      { kind: 'textarea', id: 'description', label: describe },
    ],
  };
}

const CONTRIBUTIONS = 'Provide all contributions made to the organization, if any';

export const s29: SectionDef = {
  id: '29',
  title: 'Association Record',
  group: 'Conduct, health and finances',
  lookback: 'Ever',
  help: {
    form:
      'The following pertain to your associations. You are required to answer the questions fully and truthfully, and your failure to do so could be grounds for an ' +
      'adverse employment, security, or credentialing decision. For the purpose of this question, terrorism is defined as any criminal acts that involve violence or are ' +
      'dangerous to human life and appear to be intended to intimidate or coerce a civilian population to influence the policy of a government by intimidation or ' +
      'coercion or to affect the conduct of a government by mass destruction, assassination or kidnapping.',
    note: 'Seven EVER questions about terrorism and organizations that seek to overthrow the U.S. Government by force or to deprive others of their constitutional rights by force. Most people answer NO to all seven.',
  },
  fields: [
    gate(
      'terroristOrg',
      "29.1 Are you now or have you EVER been a member of an organization dedicated to terrorism, either with an awareness of the organization's dedication to that end, or with the specific intent to further such activities?",
    ),
    orgList(
      'terroristOrgs',
      'terroristOrg',
      "Complete the following if you responded 'YES' to being or ever having been a member of an organization dedicated to terrorism, either with an awareness of the organization's dedication to that end, or with the specific intent to further such activities.",
      CONTRIBUTIONS,
    ),

    gate('terroristActs', '29.2 Have you EVER knowingly engaged in any acts of terrorism?'),
    activityList(
      'terroristActivities',
      'terroristActs',
      "Complete the following if you responded 'Yes' to EVER having knowingly engaged in any acts of terrorism.",
      'Describe the nature and reasons for the activity',
      'Provide the dates for any such activities',
    ),

    gate('advocated', '29.3 Have you EVER advocated any acts of terrorism or activities designed to overthrow the U.S. Government by force?'),
    activityList(
      'advocacy',
      'advocated',
      "Complete the following if you responded 'Yes' to having EVER advocated any acts of terrorism or activities designed to overthrow the U.S. Government by force.",
      'Provide the reason(s) for advocating acts of terrorism',
      'Provide the dates of advocating acts of terrorism',
    ),

    gate(
      'overthrowOrg',
      "29.4 Have you EVER been a member of an organization dedicated to the use of violence or force to overthrow the United States Government, and which engaged in activities to that end with an awareness of the organization's dedication to that end or with the specific intent to further such activities?",
    ),
    orgList(
      'overthrowOrgs',
      'overthrowOrg',
      "Complete the following if you responded 'Yes' to having EVER been a member of an organization dedicated to the use of violence or force to overthrow the United States Government, and which engaged in activities to that end with an awareness of the organization's dedication to that end or with the specific intent to further such activities.",
      CONTRIBUTIONS,
    ),

    gate(
      'rightsOrg',
      '29.5 Have you EVER been a member of an organization that advocates or practices commission of acts of force or violence to discourage others from exercising their rights under the U.S. Constitution or any state of the United States with the specific intent to further such action?',
    ),
    orgList(
      'rightsOrgs',
      'rightsOrg',
      "Complete the following if you responded 'Yes' to being or EVER having been a member of an organization that advocates or practices commission of acts of force or violence to discourage others from exercising their rights under the U.S. Constitution or that of any state of the U.S. with the specific intent to further such action.",
      'Provide all contributions (in U.S. dollars) made to the organization, if any',
    ),

    gate('overthrowActs', '29.6 Have you EVER knowingly engaged in activities designed to overthrow the U.S. Government by force?'),
    activityList(
      'overthrowActivities',
      'overthrowActs',
      "Complete the following if you responded 'Yes' to having EVER knowingly engaged in activities designed to overthrow the U.S. Government by force.",
      'Describe the nature and reasons for the activity',
      'Provide the dates of such activities',
    ),

    gate('terroristAssociates', '29.7 Have you EVER associated with anyone involved in activities to further terrorism?'),
    {
      kind: 'list',
      id: 'terroristAssociations',
      label: 'Associations',
      itemLabel: 'association',
      addLabel: 'Add an association',
      showIf: isYes('terroristAssociates'),
      help: {
        form: "Complete the following if you responded 'Yes' to having EVER associated with anyone involved in activities to further terrorism.",
      },
      summary: (e) => String(e.explanation ?? '').slice(0, 80),
      fields: [{ kind: 'textarea', id: 'explanation', label: 'Provide explanation' }],
    },
  ],
};
