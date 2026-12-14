import type {
  AddressValue,
  Ctx,
  DateRangeValue,
  DateValue,
  Field,
  NameValue,
  PhoneValue,
  Scope,
  SectionDef,
} from '../schema/types';
import { computeCoverage, type CoverageResult } from './coverage';
import { toMonth } from './dates';

export type SectionStatus = 'not-started' | 'in-progress' | 'done' | 'attention' | 'draft';

export interface Issue {
  /** Dotted path to the field, e.g. "residences.2.dates". */
  path: string;
  label: string;
  message: string;
  /** Which entry the field is in, e.g. "Residence #2", when it is inside a list. */
  where?: string;
}

export interface SectionReport {
  id: string;
  status: SectionStatus;
  /** Required items answered / required items visible. */
  answered: number;
  required: number;
  issues: Issue[];
  coverage: CoverageResult[];
}

export interface EvalOptions {
  asOf: Date;
  /**
   * "Trust this browser". When false, sensitive fields (SSN, passport and
   * document numbers) are grayed out in the UI and not counted here.
   */
  trusted: boolean;
}

export function isVisible(field: Field, ctx: Ctx): boolean {
  return field.showIf ? field.showIf(ctx) : true;
}

function isRequired(field: Field): boolean {
  return field.kind !== 'info' && field.required !== false;
}

export function isSensitive(field: Field): boolean {
  return field.kind === 'ssn' || ('sensitive' in field && !!field.sensitive);
}

const nonEmpty = (s: unknown) => typeof s === 'string' && s.trim() !== '';

/** Whether a single (non-list, non-group) field counts as answered. */
export function isAnswered(field: Field, scope: Scope): boolean {
  if ('naLabel' in field && field.naLabel && scope[`${field.id}:na`]) return true;
  const v = scope[field.id];
  switch (field.kind) {
    case 'text':
    case 'textarea':
    case 'email':
    case 'number':
    case 'money':
    case 'country':
    case 'state':
    case 'radio':
    case 'select':
    case 'yesno':
      return nonEmpty(v);
    case 'ssn':
      return typeof v === 'string' && /^\d{9}$/.test(v.replace(/\D/g, ''));
    case 'checkboxes':
      return Array.isArray(v) && v.length > 0;
    case 'date': {
      const d = (v ?? {}) as DateValue;
      return nonEmpty(d.value);
    }
    case 'daterange': {
      const r = (v ?? {}) as DateRangeValue;
      return nonEmpty(r.from) && (r.present || nonEmpty(r.to));
    }
    case 'name': {
      const n = (v ?? {}) as NameValue;
      return nonEmpty(n.last) && nonEmpty(n.first) && (n.nmn || nonEmpty(n.middle));
    }
    case 'address': {
      const a = (v ?? {}) as AddressValue;
      if (field.apoOnly) return nonEmpty(a.street) && nonEmpty(a.apoType) && nonEmpty(a.apoState) && nonEmpty(a.zip);
      const streetOk = field.street === false || nonEmpty(a.street);
      if (!streetOk || !nonEmpty(a.city)) return false;
      const isUS = !a.country || a.country === 'United States';
      if (!isUS) return nonEmpty(a.country);
      return nonEmpty(a.state) && (field.zip === false || /^\d{5}$/.test(a.zip ?? ''));
    }
    case 'phone': {
      const p = (v ?? {}) as PhoneValue;
      return nonEmpty(p.number);
    }
    default:
      return true;
  }
}

/** Field-level validation messages beyond "required". */
function validate(field: Field, scope: Scope): string | undefined {
  const v = scope[field.id];
  if (field.kind === 'daterange') {
    const r = (v ?? {}) as DateRangeValue;
    const a = toMonth(r.from);
    const b = toMonth(r.to);
    if (a !== undefined && b !== undefined && !r.present && b < a) return 'The To date is before the From date.';
  }
  if (field.kind === 'email' && nonEmpty(v) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) {
    return 'This does not look like an email address.';
  }
  if (field.kind === 'address') {
    const a = (v ?? {}) as AddressValue;
    const isUS = !field.apoOnly && (!a.country || a.country === 'United States');
    if (isUS && nonEmpty(a.zip) && !/^\d{5}$/.test(a.zip!)) return 'Use a 5-digit ZIP code.';
  }
  return undefined;
}

interface Tally {
  answered: number;
  required: number;
  touched: boolean;
  issues: Issue[];
}

function walk(fields: Field[], ctx: Ctx, path: string, tally: Tally, trusted: boolean, where = '') {
  for (const field of fields) {
    if (field.kind === 'info') continue;
    if (!isVisible(field, ctx)) continue;
    const here = path ? `${path}.${field.id}` : field.id;

    if (field.kind === 'group') {
      if (field.requireAny) {
        const kids = field.fields.filter(
          (f) => f.kind !== 'info' && f.kind !== 'group' && f.kind !== 'list' && isVisible(f, ctx),
        );
        const any = kids.some((f) => isAnswered(f, ctx.scope));
        if (kids.some((f) => ctx.scope[f.id] !== undefined)) tally.touched = true;
        tally.required += 1;
        if (any) tally.answered += 1;
        else tally.issues.push({ ...(where ? { where } : {}), path: here, label: field.label, message: 'Not answered yet.' });
        for (const f of kids) {
          const problem = validate(f, ctx.scope);
          if (problem) tally.issues.push({ ...(where ? { where } : {}), path: path ? `${path}.${f.id}` : f.id, label: f.label, message: problem });
        }
        continue;
      }
      walk(field.fields, ctx, path, tally, trusted, where);
      continue;
    }

    if (field.kind === 'list') {
      const entries = (ctx.scope[field.id] as Scope[] | undefined) ?? [];
      if (entries.length) tally.touched = true;
      const min = field.min ?? 1;
      if (entries.length < min) {
        tally.required += 1;
        tally.issues.push({ ...(where ? { where } : {}),
          path: here,
          label: field.label,
          message:
            min === 1
              ? `Add at least one ${field.itemLabel}.`
              : `Add ${min} ${field.itemLabelPlural ?? field.itemLabel + 's'} (${entries.length} so far).`,
        });
      }
      entries.forEach((entry, i) => {
        const label = `${field.itemLabel.charAt(0).toUpperCase()}${field.itemLabel.slice(1)} #${i + 1}`;
        walk(field.fields, { ...ctx, scope: entry }, `${here}.${i}`, tally, trusted, where ? `${where} › ${label}` : label);
      });
      continue;
    }

    if (!trusted && isSensitive(field)) continue;
    const answered = isAnswered(field, ctx.scope);
    const raw = ctx.scope[field.id];
    if ((raw !== undefined && raw !== '') || ctx.scope[`${field.id}:na`]) tally.touched = true;
    if (isRequired(field)) {
      tally.required += 1;
      if (answered) tally.answered += 1;
      else tally.issues.push({ ...(where ? { where } : {}), path: here, label: field.label, message: 'Not answered yet.' });
    }
    const problem = validate(field, ctx.scope);
    if (problem) tally.issues.push({ ...(where ? { where } : {}), path: here, label: field.label, message: problem });
  }
}

/** Completion of one list entry (used for the badge on collapsed entry cards). */
export function evaluateEntry(fields: Field[], ctx: Ctx, trusted: boolean): { answered: number; required: number; issues: Issue[] } {
  const tally: Tally = { answered: 0, required: 0, touched: false, issues: [] };
  walk(fields, ctx, '', tally, trusted);
  return { answered: tally.answered, required: tally.required, issues: tally.issues };
}

export function evaluateSection(
  def: SectionDef,
  all: Record<string, Scope>,
  opts: EvalOptions,
): SectionReport {
  const section = all[def.id] ?? {};
  if (def.draft) {
    return { id: def.id, status: 'draft', answered: 0, required: 0, issues: [], coverage: [] };
  }
  const ctx: Ctx = { scope: section, section, all, asOf: opts.asOf };
  const tally: Tally = { answered: 0, required: 0, touched: false, issues: [] };
  walk(def.fields, ctx, '', tally, opts.trusted);

  const coverage: CoverageResult[] = [];
  const dob = ((all['2'] ?? {}).dob as DateValue | undefined)?.value;
  for (const rule of def.coverage ?? []) {
    if (rule.when && !rule.when(ctx)) continue;
    const entries = (section[rule.list] as Scope[] | undefined) ?? [];
    const result = computeCoverage({ rule, entries, asOf: opts.asOf, dob });
    coverage.push(result);
    if (result.segments.length && result.gaps.length && !rule.informational) {
      tally.issues.push({
        path: rule.list,
        label: rule.label,
        message: `${result.gaps.length} gap${result.gaps.length === 1 ? '' : 's'} in your ${rule.label.toLowerCase()}.`,
      });
    }
  }

  let status: SectionStatus;
  if (!tally.touched) status = 'not-started';
  else if (tally.issues.some((i) => i.message !== 'Not answered yet.' && !i.message.startsWith('Add ')))
    status = 'attention';
  else if (tally.issues.length === 0) status = 'done';
  else status = 'in-progress';

  return { id: def.id, status, answered: tally.answered, required: tally.required, issues: tally.issues, coverage };
}

export interface OverallProgress {
  sectionsDone: number;
  sectionsTotal: number;
  answered: number;
  required: number;
  percent: number;
}

export function overallProgress(reports: SectionReport[]): OverallProgress {
  const live = reports.filter((r) => r.status !== 'draft');
  const sectionsDone = live.filter((r) => r.status === 'done').length;
  // Weight each section equally so a long section does not swamp short ones;
  // an untouched section with a single gate question still counts as one.
  const fractions = live.map((r) =>
    r.status === 'done' ? 1 : r.required ? Math.min(r.answered / r.required, 0.99) : 0,
  );
  const percent = live.length ? Math.round((fractions.reduce((a, b) => a + b, 0) / live.length) * 100) : 0;
  return {
    sectionsDone,
    sectionsTotal: live.length,
    answered: live.reduce((a, r) => a + r.answered, 0),
    required: live.reduce((a, r) => a + r.required, 0),
    percent,
  };
}
