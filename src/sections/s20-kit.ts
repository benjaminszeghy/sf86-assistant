/**
 * Field kits shared by Sections 20A, 20B and 20C only. Kept beside those
 * sections so the shared helpers in common.ts stay untouched.
 */
import type { Condition, DateValue, Field, ListField, Scope } from '../schema/types';
import { formatStored } from '../engine/dates';
import { address, isYes, joinSummary, name, nameText } from './common';

/** Who in the household a 20A entry belongs to (the form's "Specify (Check all that apply)"). */
export function whoChecklist(id = 'who'): Field {
  return {
    kind: 'checkboxes',
    id,
    label: 'Specify (check all that apply)',
    options: [
      { value: 'self', label: 'Yourself' },
      { value: 'spouse', label: 'Spouse or legally recognized civil union/domestic partner' },
      { value: 'cohabitant', label: 'Cohabitant' },
      { value: 'children', label: 'Dependent children' },
    ],
  };
}

/**
 * A U.S. dollar amount followed by the form's "Est." box.
 * TODO(foundation): a `money` field with a built-in Est. checkbox would replace the separate checkbox.
 */
export function money(id: string, label: string, extra: Partial<Field> = {}): Field[] {
  const showIf = (extra as { showIf?: Condition }).showIf;
  return [
    { kind: 'money', id, label, width: 'half', ...extra } as Field,
    {
      kind: 'checkboxes',
      id: `${id}Est`,
      label: 'Estimated?',
      required: false,
      width: 'half',
      showIf,
      options: [{ value: 'est', label: 'Est.' }],
    },
  ];
}

/** The form's "Country #1 / Country #2" pair: the first is required, the second optional. */
export function countryPair(id: string, label: string, showIf?: Condition): Field[] {
  return [
    { kind: 'country', id: `${id}1`, label: `${label} (country #1)`, width: 'half', showIf },
    { kind: 'country', id: `${id}2`, label: `${label} (country #2, if any)`, width: 'half', required: false, showIf },
  ];
}

/** Condition: the date field `id` in the current scope has a value. */
export const hasDate =
  (id: string): Condition =>
  (ctx) =>
    !!((ctx.scope[id] as DateValue | undefined)?.value);

export function dateText(v: unknown): string {
  const d = (v ?? {}) as DateValue;
  return d.value ? formatStored(d.value) + (d.est ? ' (est.)' : '') : '';
}

/** "Are there any co-owners...?" followed by an unlimited co-owner list (the form prints two slots). */
export function coOwners(gateId: string, question: string, relationshipLabel: string): Field[] {
  const list: ListField = {
    kind: 'list',
    id: `${gateId}List`,
    label: 'Co-owners',
    itemLabel: 'co-owner',
    addLabel: 'Add a co-owner',
    showIf: isYes(gateId),
    summary: (e: Scope) => joinSummary(nameText(e.name), String(e.relationship ?? '')),
    fields: [
      name('name', 'Full name of co-owner'),
      address('address', "Co-owner's current address", {
        help: {
          form: 'Provide the co-owner\'s current address. (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code.)',
        },
      }),
      ...countryPair('citizenship', "Co-owner's country of citizenship"),
      { kind: 'text', id: 'relationship', label: relationshipLabel, width: 'full' },
    ],
  };
  return [{ kind: 'yesno', id: gateId, label: question, width: 'full' }, list];
}

/** Yes/no incident question with an explanation box when YES. */
export function yesExplain(id: string, label: string): Field[] {
  return [
    { kind: 'yesno', id, label, width: 'full' },
    { kind: 'textarea', id: `${id}Explain`, label: 'If yes, provide explanation.', showIf: isYes(id) },
  ];
}

export const IMMEDIATE_FAMILY =
  "For this question, 'Immediate Family' means your spouse or legally recognized civil union/domestic partner, parents, " +
  'step-parents, siblings, half and stepsiblings, children, step-children, and cohabitant.';

export const FOREIGN_NATIONAL = 'A foreign national is defined as any person who is not a citizen or national of the U.S.';
