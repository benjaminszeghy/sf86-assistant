/**
 * Small helpers shared by Sections 25-29 only. Candidates for common.ts once
 * the foundation thread adopts them.
 */
import type { ChoiceOption, Field } from '../schema/types';
import { formatStored } from '../engine/dates';
import { address } from './common';

/** "Mar 2021 (est.)" for a stored month/day date value. */
export function dateText(v: unknown): string {
  const d = (v ?? {}) as { value?: string; est?: boolean };
  return d.value ? formatStored(d.value) + (d.est ? ' (est.)' : '') : '';
}

export function optionLabel(opts: ChoiceOption[], v: unknown): string {
  return opts.find((o) => o.value === v)?.label ?? '';
}

export function moneyText(v: unknown): string {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? `$${s.replace(/^\$/, '')}` : '';
}

/** Dollar amount with the form's "Est." box. */
export function money(id: string, label: string, extra: Partial<Field> = {}): Field[] {
  return [{ kind: 'money', id, label, width: 'half', allowEst: true, ...extra } as Field];
}

/** "Provide the address ... (Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)" */
export const ADDRESS_HINT =
  '(Provide City and Country if outside the United States; otherwise, provide City, State and Zip Code)';

export function formAddress(id: string, label: string): Field {
  return address(id, label, { help: { form: `${label}. ${ADDRESS_HINT}` } });
}
