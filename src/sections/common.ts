/**
 * Building blocks shared by section definitions. Prefer these over hand-built
 * fields so every section words and stores things the same way.
 */
import type {
  AddressField,
  ChoiceField,
  Condition,
  Ctx,
  DateRangeValue,
  Field,
  Help,
  InfoField,
  NameField,
  NameValue,
  PhoneField,
  Scope,
} from '../schema/types';
import { formatStored, monthOf, toMonth } from '../engine/dates';

/** Condition: field `id` in the current scope is "yes". */
export const isYes =
  (id: string): Condition =>
  (ctx) =>
    ctx.scope[id] === 'yes';

/** Condition: field `id` in the current scope equals one of `values`. */
export const isOneOf =
  (id: string, ...values: string[]): Condition =>
  (ctx) =>
    values.includes(String(ctx.scope[id] ?? ''));

/** Condition: checkbox list `id` includes `value`. */
export const hasChecked =
  (id: string, value: string): Condition =>
  (ctx) =>
    Array.isArray(ctx.scope[id]) && (ctx.scope[id] as string[]).includes(value);

/** Condition: the address in `id` is outside the United States. */
export const isForeign =
  (id: string): Condition =>
  (ctx) => {
    const a = ctx.scope[id] as { country?: string } | undefined;
    return !!a?.country && a.country !== 'United States';
  };

/**
 * Condition: the daterange `id` in the current scope reaches into the last
 * `years` years before the reference date (used for Section 11's verifier).
 */
export const withinLastYears =
  (id: string, years: number): Condition =>
  (ctx: Ctx) => {
    const r = ctx.scope[id] as DateRangeValue | undefined;
    if (!r) return false;
    if (r.present) return true;
    const end = toMonth(r.to);
    if (end === undefined) return false;
    return end >= monthOf(ctx.asOf) - years * 12 + 1;
  };

export const and =
  (...conds: Condition[]): Condition =>
  (ctx) =>
    conds.every((c) => c(ctx));

/** The YES / NO gate that opens a section or subsection. */
export function gate(id: string, label: string, help?: Help, extra: Partial<ChoiceField> = {}): ChoiceField {
  return { kind: 'yesno', id, label, help, ...extra };
}

export function name(id: string, label: string, extra: Partial<NameField> = {}): NameField {
  return { kind: 'name', id, label, ...extra };
}

export function address(id: string, label: string, extra: Partial<AddressField> = {}): AddressField {
  return { kind: 'address', id, label, ...extra };
}

/**
 * The form's recurring APO/FPO pattern: "Did you have an APO/FPO address while at
 * this location?" followed by the APO/FPO address when YES.
 */
export function apoPair(id: string, question: string, extra: { showIf?: Condition } = {}): Field[] {
  return [
    { kind: 'yesno', id: `${id}HasApo`, label: question, showIf: extra.showIf, width: 'full' },
    {
      kind: 'address',
      id: `${id}Apo`,
      label: 'APO/FPO address',
      apoOnly: true,
      showIf: extra.showIf ? and(extra.showIf, isYes(`${id}HasApo`)) : isYes(`${id}HasApo`),
    },
  ];
}

/** The form's three-phone block with "I don't know" on each. At least the first is required. */
export function phoneTrio(prefix: string): PhoneField[] {
  return [
    { kind: 'phone', id: `${prefix}Evening`, label: 'Evening telephone number', naLabel: "I don't know", width: 'third' },
    { kind: 'phone', id: `${prefix}Daytime`, label: 'Daytime telephone number', naLabel: "I don't know", width: 'third' },
    { kind: 'phone', id: `${prefix}Cell`, label: 'Cell/mobile telephone number', naLabel: "I don't know", width: 'third' },
  ];
}

/* ---------- summaries for collapsed entry cards ---------- */

export function nameText(v: unknown): string {
  const n = (v ?? {}) as NameValue;
  return [n.first, n.nmn ? '' : n.middle, n.last, n.suffix].filter(Boolean).join(' ');
}

export function rangeText(v: unknown): string {
  const r = (v ?? {}) as DateRangeValue;
  if (!r.from && !r.to && !r.present) return '';
  const a = r.from ? formatStored(r.from) + (r.fromEst ? ' (est.)' : '') : '?';
  const b = r.present ? 'Present' : r.to ? formatStored(r.to) + (r.toEst ? ' (est.)' : '') : '?';
  return `${a} to ${b}`;
}

export function placeText(v: unknown): string {
  const a = (v ?? {}) as { city?: string; state?: string; country?: string };
  const tail = a.country && a.country !== 'United States' ? a.country : a.state;
  return [a.city, tail].filter(Boolean).join(', ');
}

export function joinSummary(...parts: (string | undefined)[]): string {
  return parts.filter((p) => p && p.trim()).join(' · ');
}

export type { Scope };

/**
 * Visible list of the items an "any of the following" question asks about, so
 * the user sees them without opening the help popover. Shown above the gate.
 */
export function followingList(id: string, items: string[], extra: Partial<InfoField> = {}): InfoField {
  return {
    kind: 'info',
    id,
    label: 'This question covers any of the following:',
    help: { form: items.map((i) => `• ${i}`).join('\n\n') },
    ...extra,
  };
}
