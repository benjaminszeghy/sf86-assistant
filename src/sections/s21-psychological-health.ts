import type { Condition, Field, SectionDef } from '../schema/types';
import { address, gate, isOneOf, isYes, joinSummary, name, nameText, placeText, rangeText } from './common';
import { formatStored } from '../engine/dates';

const ADDRESS_HELP =
  '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)';

const dateText = (v: unknown) => {
  const d = (v ?? {}) as { value?: string; est?: boolean };
  return d.value ? formatStored(d.value) + (d.est ? ' (est.)' : '') : '';
};

/** 21E's last question applies only when 21A, 21B, 21C and 21D were all answered NO. */
const allOthersNo: Condition = (ctx) =>
  ['has21A', 'has21B', 'has21C', 'has21D'].every((id) => ctx.section[id] === 'no');

/** Appeals of a court or agency order (21A and 21B). */
function appealFields(): Field[] {
  return [
    {
      kind: 'yesno',
      id: 'appealed',
      label: 'Was this matter appealed to a higher court or administrative agency?',
    },
    {
      kind: 'list',
      id: 'appeals',
      label: 'Appeals',
      itemLabel: 'appeal',
      addLabel: 'Add an appeal',
      showIf: isYes('appealed'),
      summary: (e) => joinSummary(String(e.court ?? ''), String(e.disposition ?? '')),
      fields: [
        { kind: 'text', id: 'court', label: 'Provide the name of the court or administrative agency.' },
        address('courtAddress', 'Provide the address of the court or administrative agency.', {
          help: { form: `Provide the address of the court or administrative agency. ${ADDRESS_HELP}` },
        }),
        { kind: 'textarea', id: 'disposition', label: 'Provide the final disposition.' },
      ],
    },
  ];
}

/** Health care professional and treatment facility, with the form's "Same as above" boxes. */
function professionalAndFacility(prefix: 'pro' | 'diag'): Field[] {
  const proLabel =
    prefix === 'diag'
      ? 'Provide the name of the health care professional who diagnosed you, or is currently treating you for such diagnosis, or with whom you have discussed such condition.'
      : 'Provide the name of the health care professional.';
  return [
    name(`${prefix}Name`, 'Name of the health care professional', { help: { form: proLabel }, role: 'Health care professional', contactFields: [`${prefix}Phone`, `${prefix}Address`] }),
    {
      kind: 'phone',
      id: `${prefix}Phone`,
      label: 'Provide the telephone number of the health care professional.',
      timeOfDay: true,
    },
    address(`${prefix}Address`, 'Address of the health care professional', {
      help: {
        form:
          (prefix === 'diag'
            ? 'Provide the address of the health care professional who diagnosed you, or is currently treating you for such diagnosis, or with whom you have discussed such condition. '
            : 'Provide the address of the health care professional. ') + ADDRESS_HELP,
      },
    }),
    {
      kind: 'text',
      id: 'facilityName',
      label: 'Provide the name of any agency/organization/facility where counseling/treatment was provided.',
      naLabel: 'Same as above',
    },
    {
      kind: 'address',
      id: 'facilityAddress',
      label: 'Address of the agency/organization/facility where counseling/treatment was provided',
      naLabel: 'Same as above',
      help: {
        form: `Provide the address of agency/organization/facility where counseling/treatment was provided. ${ADDRESS_HELP}`,
        note: 'Check "Same as above" if this is the health care professional\'s address.',
      },
    },
    {
      kind: 'phone',
      id: 'facilityPhone',
      label: 'Provide the telephone number of the agency/organization/facility.',
      timeOfDay: true,
      naLabel: 'Same as above',
    },
  ];
}

export const s21: SectionDef = {
  id: '21',
  title: 'Psychological and Emotional Health',
  group: 'Conduct, health and finances',
  lookback: 'Ever',
  help: {
    form:
      'The U.S. government recognizes the critical importance of mental health and advocates proactive management of mental health conditions to support the ' +
      'wellness and recovery of Federal employees and others. Every day individuals with mental health conditions carry out their duties without presenting a ' +
      'security risk. While most individuals with mental health conditions do not present security risks, there may be times when such a condition can affect a ' +
      "person's eligibility for a security clearance.\n\n" +
      'Individuals experience a range of reactions to traumatic events. For example, the death of a loved one, divorce, major injury, service in a military combat ' +
      'environment, sexual assault, domestic violence, or other difficult work-related, family, personal, or medical issues may lead to grief, depression, or other ' +
      'responses. The government recognizes that mental health counseling and treatment may provide important support for those who have experienced such ' +
      'events, as well as for those with other mental health conditions. Nothing in this questionnaire is intended to discourage those who might benefit from such ' +
      'treatment from seeking it.\n\n' +
      'Mental health treatment and counseling, in and of itself, is not a reason to revoke or deny eligibility for access to classified information or for holding a ' +
      'sensitive position, suitability or fitness to obtain or retain Federal or contract employment, or eligibility for physical or logical access to federally controlled ' +
      'facilities or information systems. Seeking or receiving mental health care for personal wellness and recovery may contribute favorably to decisions about ' +
      'your eligibility.',
    note:
      'This section asks about five specific situations (21A to 21E). General counseling, therapy or treatment that does not fit one of them is not asked about here. ' +
      'Read each question closely and answer only what it asks.',
  },
  fields: [
    /* ---------- 21A ---------- */
    {
      kind: 'group',
      id: 'g21A',
      label: '21A. Declared mentally incompetent',
      fields: [
        gate('has21A', 'Has a court or administrative agency EVER issued an order declaring you mentally incompetent?'),
        {
          kind: 'list',
          id: 'orders21A',
          label: 'Orders declaring you mentally incompetent',
          itemLabel: 'order',
          addLabel: 'Add an order',
          showIf: isYes('has21A'),
          summary: (e) => joinSummary(dateText(e.date), String(e.court ?? '')),
          fields: [
            { kind: 'date', id: 'date', label: 'Provide the date this occurred.', precision: 'month' },
            {
              kind: 'text',
              id: 'court',
              label: 'Provide the name of the court or administrative agency that declared you mentally incompetent.',
            },
            address('courtAddress', 'Provide the address of the court or administrative agency.', {
              help: { form: `Provide the address of the court or administrative agency. ${ADDRESS_HELP}` },
            }),
            ...appealFields(),
          ],
        },
      ],
    },

    /* ---------- 21B ---------- */
    {
      kind: 'group',
      id: 'g21B',
      label: '21B. Ordered to consult with a mental health professional',
      fields: [
        gate(
          'has21B',
          'Has a court or administrative agency EVER ordered you to consult with a mental health professional (for example, a psychiatrist, psychologist, licensed clinical social worker, etc.)?',
          {
            form:
              'An order to a military member by a superior officer is not within the scope of this question, and therefore would not require an affirmative response. ' +
              'An order by a military court would be within the scope of the question and would require an affirmative response.',
            note: 'Only orders from a court or administrative agency count. An order from a commanding officer does not.',
          },
        ),
        {
          kind: 'list',
          id: 'orders21B',
          label: 'Orders to consult with a mental health professional',
          itemLabel: 'order',
          addLabel: 'Add an order',
          showIf: isYes('has21B'),
          summary: (e) => joinSummary(dateText(e.date), String(e.court ?? '')),
          fields: [
            { kind: 'date', id: 'date', label: 'Provide the date this occurred.', precision: 'month' },
            {
              kind: 'text',
              id: 'court',
              label:
                'Provide the name of the court or administrative agency that ordered you to consult with a mental health professional.',
            },
            address('courtAddress', 'Provide the address of the court or administrative agency.', {
              help: { form: `Provide the address of the court or administrative agency. ${ADDRESS_HELP}` },
            }),
            { kind: 'textarea', id: 'disposition', label: 'Provide the final disposition.' },
            ...appealFields(),
          ],
        },
      ],
    },

    /* ---------- 21C ---------- */
    {
      kind: 'group',
      id: 'g21C',
      label: '21C. Hospitalization',
      fields: [
        gate('has21C', 'Have you EVER been hospitalized for a mental health condition?'),
        {
          kind: 'list',
          id: 'hospitalizations',
          label: 'Hospitalizations',
          itemLabel: 'hospitalization',
          addLabel: 'Add a hospitalization',
          showIf: isYes('has21C'),
          summary: (e) => joinSummary(rangeText(e.dates), String(e.facility ?? '')),
          fields: [
            { kind: 'daterange', id: 'dates', label: 'Provide the dates of treatment.', precision: 'month' },
            { kind: 'text', id: 'facility', label: 'Provide the name of the facility where treatment was provided.' },
            address('facilityAddress', 'Provide the address of the facility where treatment was provided.', {
              help: { form: `Provide the address of the facility where treatment was provided. ${ADDRESS_HELP}` },
            }),
            {
              kind: 'radio',
              id: 'admission',
              label: 'Was the admission voluntary or involuntary?',
              options: [
                { value: 'voluntary', label: 'Voluntary' },
                { value: 'involuntary', label: 'Involuntary' },
              ],
            },
            { kind: 'textarea', id: 'explanation', label: 'Explanation', showIf: isOneOf('admission', 'voluntary', 'involuntary') },
          ],
        },
      ],
    },

    /* ---------- 21D ---------- */
    {
      kind: 'group',
      id: 'g21D',
      label: '21D. Diagnosis of a specified condition',
      fields: [
        gate(
          'has21D',
          'Have you EVER been diagnosed by a physician or other health professional (for example, a psychiatrist, psychologist, licensed clinical social worker, or nurse practitioner) with psychotic disorder, schizophrenia, schizoaffective disorder, delusional disorder, bipolar mood disorder, borderline personality disorder, or antisocial personality disorder?',
          {
            form:
              'The following question asks whether you have been diagnosed with a specified mental health condition that may, particularly if untreated, impact your ' +
              'judgment, reliability, or trustworthiness. If you answer in the affirmative, we will seek additional information about the seriousness and symptoms of the ' +
              'condition, as well as any applicable course of treatment. It is important to note that any such diagnosis, in and of itself, is not a reason to revoke or deny ' +
              'eligibility for access to classified information or for holding a sensitive position, suitability or fitness to obtain or retain Federal or contract employment, or ' +
              'eligibility for physical or logical access to federally controlled facilities or information systems.',
            note: 'This asks only about the seven conditions named. Other diagnoses are not part of this question.',
          },
        ),
        {
          kind: 'list',
          id: 'diagnoses',
          label: 'Diagnoses',
          itemLabel: 'diagnosed condition',
          addLabel: 'Add a diagnosis',
          showIf: isYes('has21D'),
          summary: (e) => joinSummary(String(e.condition ?? ''), rangeText(e.dates), nameText(e.diagName)),
          fields: [
            {
              kind: 'select',
              id: 'condition',
              label: 'Identify the diagnosis or health condition.',
              options: [
                { value: 'Psychotic disorder', label: 'Psychotic disorder' },
                { value: 'Schizophrenia', label: 'Schizophrenia' },
                { value: 'Schizoaffective disorder', label: 'Schizoaffective disorder' },
                { value: 'Delusional disorder', label: 'Delusional disorder' },
                { value: 'Bipolar mood disorder', label: 'Bipolar mood disorder' },
                { value: 'Borderline personality disorder', label: 'Borderline personality disorder' },
                { value: 'Antisocial personality disorder', label: 'Antisocial personality disorder' },
              ],
            },
            { kind: 'daterange', id: 'dates', label: 'Provide the dates of diagnosis.', precision: 'month' },
            ...professionalAndFacility('diag'),
            { kind: 'yesno', id: 'effective', label: 'Was the counseling/treatment effective in managing your symptoms?' },
            { kind: 'textarea', id: 'notEffectiveExplanation', label: 'If no, provide explanation', showIf: isOneOf('effective', 'no') },
          ],
        },
        gate('inTreatment', '21D.1 Are you currently in treatment?', undefined, { showIf: isYes('has21D') }),
        {
          kind: 'list',
          id: 'currentTreatment',
          label: 'Current treatment',
          itemLabel: 'health care professional',
          addLabel: 'Add a health care professional',
          showIf: (ctx) => ctx.scope.has21D === 'yes' && ctx.scope.inTreatment === 'yes',
          summary: (e) => joinSummary(nameText(e.proName), placeText(e.proAddress)),
          fields: [
            name('proName', 'Provide the name of the health care professional providing such treatment.', { role: 'Health care professional' }),
            address('proAddress', 'Provide the address of the health care professional.', {
              help: { form: `Provide the address of the health care professional. ${ADDRESS_HELP}` },
            }),
            {
              kind: 'phone',
              id: 'proPhone',
              label: 'Provide the telephone number of the health care professional.',
              timeOfDay: true,
            },
          ],
        },
        {
          kind: 'yesno',
          id: 'changedTreatment',
          label:
            'In the last seven years, have there been any occasions when you did not consult with a medical professional before altering or discontinuing, or failing to start a prescribed course of treatment for any of the listed diagnoses?',
          showIf: isYes('has21D'),
        },
        {
          kind: 'textarea',
          id: 'changedTreatmentExplanation',
          label: 'Explanation',
          required: false,
          showIf: (ctx) => ctx.scope.has21D === 'yes' && ctx.scope.changedTreatment === 'yes',
          help: { note: 'The form does not print an explanation box for this question, but you may be asked about it. Optional here.' },
        },
      ],
    },

    /* ---------- 21E ---------- */
    {
      kind: 'group',
      id: 'g21E',
      label: '21E. Condition affecting judgment, reliability or trustworthiness',
      fields: [
        gate(
          'has21E',
          'Do you have a mental health or other health condition that substantially adversely affects your judgment, reliability, or trustworthiness even if you are not experiencing such symptoms today?',
          {
            form:
              '(Note: If your judgment, reliability, or trustworthiness is not substantially adversely affected by a mental health or other condition, then you should ' +
              'answer "no" even if you have a mental health or other condition requiring treatment. For example, if you are in need of emotional or mental health ' +
              'counseling as a result of service as a first responder, service in a military combat environment, having been sexually assaulted or a victim of domestic ' +
              'violence, or marital issues, but your judgment, reliability or trustworthiness is not substantially adversely affected, then answer "no.")',
            note: 'Having a condition, or being in treatment for one, is not the question. Answer YES only if the condition substantially affects your judgment, reliability or trustworthiness.',
          },
        ),
        {
          kind: 'list',
          id: 'conditions21E',
          label: 'Conditions',
          itemLabel: 'condition',
          addLabel: 'Add a condition',
          showIf: isYes('has21E'),
          summary: (e) =>
            e.treatment === 'yes'
              ? 'Received counseling or treatment'
              : e.treatment === 'no'
                ? 'No counseling or treatment'
                : e.treatment === 'decline'
                  ? 'Declined to answer about treatment'
                  : '',
          fields: [
            {
              kind: 'radio',
              id: 'treatment',
              label: 'Did you ever receive or are you currently receiving counseling or treatment for that condition?',
              help: {
                form:
                  '(You may choose not to answer this question. However, such consultation or treatment will not disqualify you and is considered to be a positive action.) ' +
                  '(If NO, provide explanation and proceed to Section 22).',
              },
              options: [
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
                { value: 'decline', label: 'I decline to answer' },
              ],
            },
            { kind: 'textarea', id: 'noTreatmentExplanation', label: 'Provide explanation', showIf: isOneOf('treatment', 'no') },
            {
              kind: 'list',
              id: 'providers',
              label: 'Counseling or treatment',
              itemLabel: 'provider',
              addLabel: 'Add a provider',
              showIf: isOneOf('treatment', 'yes'),
              summary: (e) => joinSummary(rangeText(e.dates), nameText(e.proName)),
              fields: [
                { kind: 'daterange', id: 'dates', label: 'Provide the dates of counseling or treatment', precision: 'month' },
                ...professionalAndFacility('pro'),
              ],
            },
            {
              kind: 'yesno',
              id: 'notFollowed',
              label: 'Have you ever chosen not to follow a prescribed course of treatment for any of these conditions?',
              help: {
                form:
                  "Complete the following if you responded 'No' to 21A, 21B, 21C, and 21D (All). If 'Yes' was selected for either 21A, 21B, 21C, or 21D, proceed to Section 22.",
                note: 'Asked only because you answered NO to 21A through 21D.',
              },
              showIf: (ctx) => ctx.scope.treatment === 'yes' && allOthersNo(ctx),
            },
            {
              kind: 'textarea',
              id: 'notFollowedExplanation',
              label: 'If YES, provide explanation',
              showIf: (ctx) => ctx.scope.treatment === 'yes' && allOthersNo(ctx) && ctx.scope.notFollowed === 'yes',
            },
          ],
        },
      ],
    },
  ],
};
