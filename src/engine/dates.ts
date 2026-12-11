/**
 * Month arithmetic for lookbacks and timelines.
 * A "month index" is year * 12 + (month - 1), so consecutive months differ by 1.
 */

export type MonthIndex = number;

/** Parse "YYYY-MM" or "YYYY-MM-DD" to a month index, or undefined. */
export function toMonth(value: string | undefined): MonthIndex | undefined {
  if (!value) return undefined;
  const m = /^(\d{4})-(\d{2})/.exec(value);
  if (!m) return undefined;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return undefined;
  return year * 12 + (month - 1);
}

export function monthOf(date: Date): MonthIndex {
  return date.getFullYear() * 12 + date.getMonth();
}

/** "MM/YYYY", the format the form uses. */
export function formatMonth(m: MonthIndex): string {
  const year = Math.floor(m / 12);
  const month = (m % 12) + 1;
  return `${String(month).padStart(2, '0')}/${year}`;
}

/** "YYYY-MM" storage form of a month index. */
export function monthToValue(m: MonthIndex): string {
  const year = Math.floor(m / 12);
  const month = (m % 12) + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** Display a stored date ("YYYY-MM" or "YYYY-MM-DD") the way the form writes it. */
export function formatStored(value: string | undefined): string {
  if (!value) return '';
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value);
  if (!m) return value;
  return m[3] ? `${m[2]}/${m[3]}/${m[1]}` : `${m[2]}/${m[1]}`;
}

/** Length of an inclusive month span, as "1 month", "2 years 3 months". */
export function describeSpan(start: MonthIndex, end: MonthIndex): string {
  const n = end - start + 1;
  const years = Math.floor(n / 12);
  const months = n % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} year${years === 1 ? '' : 's'}`);
  if (months || !years) parts.push(`${months} month${months === 1 ? '' : 's'}`);
  return parts.join(' ');
}
