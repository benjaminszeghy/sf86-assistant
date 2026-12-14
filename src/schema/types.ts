/**
 * Section schema for SF86 Assistant.
 *
 * Every form section is described as data (see src/sections/). The generic
 * renderer (src/ui/) and the engine (src/engine/) read these definitions, so a
 * new section needs no UI code: describe its questions here and register it in
 * src/sections/index.ts.
 *
 * Values are stored as plain JSON under answers[sectionId][fieldId]. A `list`
 * field stores an array of entry objects, each with a stable `_id`.
 */

/** Plain JSON object holding the values for one scope (a section or a list entry). */
export type Scope = Record<string, unknown>;

/** Everything a condition or summary can look at. */
export interface Ctx {
  /** Values of the current scope: the section, or the list entry being rendered. */
  scope: Scope;
  /** Values of the enclosing section (same as scope at section level). */
  section: Scope;
  /** All answers, keyed by section id. */
  all: Record<string, Scope>;
  /** Reference date for lookbacks: today, or the planned submission date. */
  asOf: Date;
}

export type Condition = (ctx: Ctx) => boolean;

/** Instruction text quoted from the form, plus an optional plain-language note. */
export interface Help {
  /** Verbatim text from the SF-86 (Revised November 2016). */
  form?: string;
  /** Short plain-language explanation written for this app. */
  note?: string;
}

interface FieldBase {
  /** Key under which the value is stored. Unique within its scope. */
  id: string;
  /** Label as worded on the form. */
  label: string;
  help?: Help;
  /** Defaults to true. Optional fields never block completion. */
  required?: boolean;
  /** Field is shown (and counted) only when this returns true. */
  showIf?: Condition;
  /**
   * Offer a checkbox that answers the field without a value, e.g.
   * "Not applicable", "I don't know", "No middle name". Stored as `${id}:na`.
   */
  naLabel?: string;
  /** SSN, passport and document numbers: masked, and excluded from storage by default. */
  sensitive?: boolean;
  /** Layout hint for the field grid. */
  width?: 'full' | 'half' | 'third';
}

export interface TextField extends FieldBase {
  kind: 'text' | 'textarea' | 'email' | 'number' | 'money';
  placeholder?: string;
  /** money/number only: offer the form's "Est." checkbox, stored as `${id}:est`. */
  allowEst?: boolean;
}

/** U.S. Social Security Number: 9 digits, always sensitive. */
export interface SsnField extends FieldBase {
  kind: 'ssn';
}

export interface ChoiceOption {
  value: string;
  label: string;
}

/** Single choice. `yesno` is shorthand for YES / NO radios. */
export interface ChoiceField extends FieldBase {
  kind: 'yesno' | 'radio' | 'select';
  options?: ChoiceOption[];
  /** For yesno: also offer "I don't know". */
  allowUnknown?: boolean;
}

/** "Check all that apply". Value is string[]. */
export interface MultiField extends FieldBase {
  kind: 'checkboxes';
  options: ChoiceOption[];
}

/** Country or U.S. state dropdowns. */
export interface PlaceField extends FieldBase {
  kind: 'country' | 'state';
}

/**
 * A date. precision 'month' stores "YYYY-MM", 'day' stores "YYYY-MM-DD".
 * Stored as { value, est } where est is the form's "Est." checkbox.
 */
export interface DateField extends FieldBase {
  kind: 'date';
  precision: 'month' | 'day';
  /** Offer the "Est." checkbox (default true). */
  allowEst?: boolean;
}

/**
 * From / To pair with "Est." on each end and a "Present" checkbox.
 * Value: DateRangeValue. These feed timelines and coverage checks.
 */
export interface DateRangeField extends FieldBase {
  kind: 'daterange';
  precision: 'month' | 'day';
  /** Offer "Present" for the To date (default true). */
  allowPresent?: boolean;
}

/** Full name: last, first, middle, suffix, with NMN and initials-only flags. Value: NameValue. */
export interface NameField extends FieldBase {
  kind: 'name';
  /** Hide the suffix input. */
  noSuffix?: boolean;
  /**
   * Who this name belongs to, for the Contacts page and the same-person checks.
   * Leave unset for another person (a contact). 'self' marks your own names
   * (Sections 1, 5, passports, documents); 'alias' marks another name of a
   * person listed nearby (a relative's maiden name), which is not a new person.
   */
  person?: 'self' | 'alias';
  /** How the Contacts page describes this person, e.g. "Residence verifier". Default: the entry label. */
  role?: string | ((scope: Scope) => string);
  /** Ids of fields in the same scope holding this person's address, phones and email. */
  contactFields?: string[];
}

/**
 * Address. U.S. addresses use state + ZIP; foreign ones use country and leave
 * state blank. `apo` offers the APO/FPO variant. Value: AddressValue.
 */
export interface AddressField extends FieldBase {
  kind: 'address';
  /** Street line required (default true). Some form addresses are city/country only. */
  street?: boolean;
  /** Ask for a ZIP code on U.S. addresses (default true). */
  zip?: boolean;
  /** Show a County input (Section 3, Section 22 locations). */
  county?: boolean;
  /** Render as an APO/FPO/DPO address only (address, APO/FPO, state code AA/AE/AP, ZIP). */
  apoOnly?: boolean;
}

/** Telephone with extension, international/DSN flag and day/night/both. Value: PhoneValue. */
export interface PhoneField extends FieldBase {
  kind: 'phone';
  /** Show the Day / Night / Both choice. */
  timeOfDay?: boolean;
}

/** Static paragraph inside a section (no value). */
export interface InfoField extends Omit<FieldBase, 'required' | 'naLabel' | 'sensitive'> {
  kind: 'info';
  tone?: 'note' | 'warning';
}

/** Nested group of fields sharing the same scope, shown with a sub-heading. */
export interface GroupField extends Omit<FieldBase, 'naLabel' | 'sensitive'> {
  kind: 'group';
  fields: Field[];
  /**
   * "At least one of these" (e.g. Section 7's three phone numbers). The group
   * counts as one required item, answered when any visible child is answered;
   * its children are not required individually. Message shown when empty.
   */
  requireAny?: string;
}

/** Repeatable entries: unlimited add / remove / reorder. Value: Scope[] with `_id`. */
export interface ListField extends Omit<FieldBase, 'naLabel' | 'sensitive'> {
  kind: 'list';
  /** Singular noun for one entry, e.g. "residence", "foreign contact". */
  itemLabel: string;
  /** Plural noun, when adding "s" is wrong (e.g. "countries"). */
  itemLabelPlural?: string;
  fields: Field[];
  /** At least this many entries when the list is shown (default 1). */
  min?: number;
  /** Only for sections the form fixes in size, e.g. Section 16's three people. */
  max?: number;
  /** One-line summary shown on a collapsed entry card. */
  summary?: (entry: Scope, index: number) => string;
  /** Text on the add button, default "Add another {itemLabel}". */
  addLabel?: string;
}

export type Field =
  | TextField
  | SsnField
  | ChoiceField
  | MultiField
  | PlaceField
  | DateField
  | DateRangeField
  | NameField
  | AddressField
  | PhoneField
  | InfoField
  | GroupField
  | ListField;

/**
 * Continuous-coverage rule for timeline sections (11, 12, 13A, 16).
 * The engine merges each entry's date range over the lookback window and
 * reports gaps.
 */
export interface CoverageRule {
  /** Id of the list field (at section level) whose entries carry the dates. */
  list: string;
  /** Id of the daterange field inside each entry. */
  range: string;
  /** Lookback window in years from the reference date. */
  years: number;
  /**
   * Form rule: do not list items before your 18th birthday unless needed to
   * show at least `minYears` of history. Uses Section 2's date of birth.
   */
  from18?: { minYears: number };
  /** Gaps up to this many months are tolerated (default 0: entries must touch). */
  toleranceMonths?: number;
  /**
   * Gaps up to this many months are shown as "short gaps" (amber) and do not
   * mark the section as needing attention. Section 11 uses this for the
   * form's rule that temporary locations under 90 days need not be listed.
   */
  shortGapMonths?: number;
  /** Explanation shown next to short gaps. */
  shortGapNote?: string;
  /** Only count coverage when this returns true (e.g. the gate was answered YES). */
  when?: Condition;
  /** Label for the timeline chart, e.g. "Residence history". */
  label: string;
  /**
   * Draw the timeline but do not require continuous coverage: gaps are shown
   * but never mark the section "needs attention" (Section 12, schools).
   */
  informational?: boolean;
  /**
   * Extra date ranges nested inside each entry that also count as coverage,
   * e.g. 13A's "additional periods with this employer".
   */
  nested?: { list: string; range: string }[];
}

export type SectionGroup =
  | 'Identity'
  | 'History'
  | 'Family and contacts'
  | 'Foreign activities'
  | 'Conduct, health and finances';

export interface SectionDef {
  /** Stable key used in storage, e.g. "11", "13A", "20C". */
  id: string;
  /** Title as printed on the form. */
  title: string;
  group: SectionGroup;
  /** Short lookback summary for the tab, e.g. "10 years", "7 years", "Ever". */
  lookback?: string;
  /** Section-level instructions from the form. */
  help?: Help;
  fields: Field[];
  coverage?: CoverageRule[];
  /** True while the section's questions are not written yet. Excluded from progress. */
  draft?: boolean;
}

/* ---------- value shapes ---------- */

export interface DateValue {
  value?: string;
  est?: boolean;
}

export interface DateRangeValue {
  from?: string;
  fromEst?: boolean;
  to?: string;
  toEst?: boolean;
  present?: boolean;
}

export interface NameValue {
  last?: string;
  first?: string;
  middle?: string;
  suffix?: string;
  /** No middle name. */
  nmn?: boolean;
  /** Name is initials only. */
  initialsOnly?: boolean;
}

export interface AddressValue {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  county?: string;
  country?: string;
  apoType?: 'APO' | 'FPO' | 'DPO';
  apoState?: 'AA' | 'AE' | 'AP';
}

export interface PhoneValue {
  number?: string;
  ext?: string;
  international?: boolean;
  time?: 'day' | 'night' | 'both';
}
