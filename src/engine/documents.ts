/**
 * "Documents to gather": a checklist built from your answers, so you know what
 * to have at hand before typing into e-App. Item ids are stored (in
 * settings.gathered) when ticked, so never rename an id; add new ones freely.
 */
import type { AddressValue, ListField, NameValue, Scope, SectionDef } from '../schema/types';
import { walkAnswers } from './walk';

export interface DocItem {
  /**
   * Stored when ticked, so it must stay stable. General items use fixed ids;
   * items for one entry use "<section>:<list>:<entry _id>:<kind>", so editing
   * the entry keeps the tick, and a different kind of record starts unticked.
   */
  id: string;
  text: string;
  /** Section it supports, for the link back. */
  sectionId: string;
  /** Optional field path inside that section to jump to. */
  path?: string;
  /** Set for items about one entry (a home, a job, a debt). */
  perEntry?: boolean;
}

interface EntryRef {
  entry: Scope;
  index: number;
  /** Index path of the entry, for the jump link. */
  path: string;
  /** The entry's summary line, or "Residence #2". */
  label: string;
  list: ListField;
}

/** Visible list entries by "<section>/<list id>", from one walk over the answers. */
function visibleEntries(sections: SectionDef[], all: Record<string, Scope>, asOf: Date): Map<string, EntryRef[]> {
  const out = new Map<string, EntryRef[]>();
  walkAnswers(sections, all, asOf, (v) => {
    if (v.field.kind !== 'list') return;
    const list = v.field;
    const raw = v.scope[list.id];
    if (!Array.isArray(raw)) return;
    const refs: EntryRef[] = [];
    raw.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object' || !(entry as Scope)._id) return;
      const e = entry as Scope;
      let summary = '';
      try {
        summary = list.summary?.(e, index) ?? '';
      } catch {
        // A summary must never break the checklist.
      }
      const fallback = `${list.itemLabel.charAt(0).toUpperCase()}${list.itemLabel.slice(1)} #${index + 1}`;
      refs.push({ entry: e, index, path: `${v.path}.${index}`, label: summary || fallback, list });
    });
    out.set(`${v.section.id}/${list.id}`, [...(out.get(`${v.section.id}/${list.id}`) ?? []), ...refs]);
  });
  return out;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

function addressText(v: unknown): string {
  const a = (v ?? {}) as AddressValue;
  const tail = a.country && a.country !== 'United States' ? a.country : a.state;
  return [str(a.street), str(a.city), str(tail)].filter(Boolean).join(', ');
}

function nameOf(v: unknown): string {
  const n = (v ?? {}) as NameValue;
  return [str(n.first), str(n.last)].filter(Boolean).join(' ');
}

const sec = (all: Record<string, Scope>, id: string): Scope => all[id] ?? {};
const yes = (scope: Scope, ...ids: string[]) => ids.some((id) => scope[id] === 'yes');
const entries = (scope: Scope, id: string): Scope[] => (Array.isArray(scope[id]) ? (scope[id] as Scope[]) : []);
const foreignPlace = (v: unknown) => {
  const c = (v as { country?: string } | undefined)?.country;
  return !!c && c !== 'United States';
};

export function documentsToGather(all: Record<string, Scope>, sections: SectionDef[] = [], asOf = new Date()): DocItem[] {
  const out: DocItem[] = [];
  const add = (id: string, sectionId: string, text: string, path?: string) => out.push({ id, sectionId, text, path });
  const visible = visibleEntries(sections, all, asOf);
  /** One item per visible entry of a list; `make` returns [kind, text] or nothing to skip the entry. */
  const perEntry = (sectionId: string, listId: string, make: (r: EntryRef) => [string, string] | undefined) => {
    for (const r of visible.get(`${sectionId}/${listId}`) ?? []) {
      const made = make(r);
      if (made) out.push({ id: `${sectionId}:${listId}:${String(r.entry._id)}:${made[0]}`, sectionId, text: made[1], path: r.path, perEntry: true });
    }
  };

  add('always:residences', '11', 'Addresses and move-in/move-out months for every home in the last 10 years, plus someone who knew you at each home in the last 3 years.');
  perEntry('11', 'residences', (r) => {
    const where = addressText(r.entry.address) || r.label;
    switch (r.entry.type) {
      case 'owned':
        return ['owned', `Deed, mortgage statement or property tax bill for ${where}.`];
      case 'rented':
        return ['rented', `Lease or rent receipts for ${where}.`];
      case 'military':
        return ['military', `Housing assignment or orders for ${where}.`];
      default:
        return ['proof', `Something showing you lived at ${where} and when, such as a lease, utility bill or mail.`];
    }
  });
  add('always:employment', '13A', 'Employer names, addresses and phone numbers, your job titles, and supervisor names and contact details for the last 10 years.');
  perEntry('13A', 'activities', (r) => {
    const e = r.entry;
    const a = String(e.activity ?? '');
    if (['military', 'guard', 'usphs'].includes(a)) return ['military', `Orders or a Leave and Earnings Statement for ${str(e.dutyStation) || r.label}.`];
    if (a === 'self') return ['self', `Business records or a tax return (Schedule C) for ${str(e.businessName) || r.label}.`];
    if (a === 'unemployment' || !a) return undefined;
    return ['job', `Offer letter, pay stub or W-2 from ${str(e.employerName) || r.label}, to confirm dates and title.`];
  });
  add('always:references', '16', 'Names, addresses, phone numbers and email addresses for three people who know you well and are not relatives.');
  add('always:relatives', '18', "Your relatives' full names, dates and places of birth, citizenship and current addresses.");
  add('always:credit', '26', 'A recent copy of your credit report, to check for debts you may have forgotten (free at AnnualCreditReport.com).');

  if (yes(sec(all, '8'), 'hasPassport')) add('passport:us', '8', 'Your U.S. passport: number, name on it, issue and expiration dates.');

  const status = sec(all, '9').status;
  if (status === 'birthAbroad') add('citizenship:abroad', '9', 'Your Consular Report of Birth Abroad (FS-240) or Certification of Birth (DS-1350 or FS-545).');
  if (status === 'naturalized') add('citizenship:naturalized', '9', 'Your Certificate of Naturalization: number, date issued and the court that issued it.');
  if (status === 'derived') add('citizenship:derived', '9', 'Your Certificate of Citizenship: number and date issued.');
  if (status === 'notCitizen') add('citizenship:noncitizen', '9', 'Your Permanent Resident Card or visa, and your I-94 record.');

  if (yes(sec(all, '10'), 'hasForeignPassport'))
    add('passport:foreign', '10', 'Each foreign passport or identity card, and the countries and dates you traveled on it.', 'passports');
  perEntry('10', 'passports', (r) => ['passport', `${str(r.entry.country) || 'Foreign'} passport or identity card (number, issue and expiration dates).`]);

  if (yes(sec(all, '12'), 'attendedLast10', 'degreeOver10'))
    add('schools', '12', 'School names, addresses and attendance dates, and the month each degree or diploma was awarded (a transcript helps).');
  perEntry('12', 'schools', (r) => ['transcript', `Transcript or diploma from ${str(r.entry.schoolName) || r.label}.`]);

  const s14 = sec(all, '14');
  if (yes(s14, 'bornMaleAfter1959') && s14.registered !== 'no')
    add('selective-service', '14', 'Your Selective Service registration number (look it up at sss.gov).', 'registrationNumber');

  if (yes(sec(all, '15'), 'servedUS')) add('military', '15', 'Your DD-214 or other service records: service number, dates, and type of discharge.');
  perEntry('15', 'service', (r) => ['dd214', `DD-214 (or NGB-22 for the Guard) for your service: ${r.label}.`]);

  const s17 = sec(all, '17');
  if (s17.status === 'married' || s17.status === 'separated') {
    add('spouse', '17', "Your marriage date and place, and your spouse's or partner's date and place of birth.");
    const spouse = nameOf(s17.spouseName);
    if (spouse) add('spouse:certificate', '17', `Marriage certificate for your marriage to ${spouse}.`, 'spouseMarriageDate');
    if (foreignPlace(s17.spousePob)) add('spouse:docs', '17', "Your spouse's or partner's citizenship or residence documents and their numbers.");
  }
  if (entries(s17, 'formerSpouses').length) add('former-spouses', '17', 'Divorce, dissolution or annulment records: dates and where each record is kept.', 'formerSpouses');
  perEntry('17', 'formerSpouses', (r) => {
    const who = nameOf(r.entry.formerName) || r.label;
    if (r.entry.formerStatus === 'widowed') return ['widowed', `Death certificate or other record for ${who}.`];
    return ['decree', `Divorce decree, dissolution or annulment record for your marriage to ${who}.`];
  });

  if (entries(sec(all, '18'), 'relatives').some((r) => foreignPlace(r.pob)))
    add('relatives:foreign', '18', 'Citizenship or residence documents for relatives born outside the United States (ask them for the document numbers).', 'relatives');
  perEntry('18', 'relatives', (r) =>
    foreignPlace(r.entry.pob)
      ? ['docs', `Citizenship or residence document details for ${nameOf(r.entry.name) || r.label} (ask them for the document number).`]
      : undefined,
  );

  const s20A = sec(all, '20A');
  if (yes(s20A, 'hasInterests', 'hasControlled', 'hasRealEstate', 'hasBenefits', 'hasSupport'))
    add('foreign-financial', '20A', 'Statements for foreign financial interests, property or benefits, with approximate values in U.S. dollars.');

  const s20C = sec(all, '20C');
  if (yes(s20C, 'traveled') && s20C.solelyGov !== 'yes')
    add('travel', '20C', 'Countries and dates of every trip abroad in the last 7 years (old itineraries, booking emails and passport stamps help).', 'trips');
  perEntry('20C', 'trips', (r) => ['itinerary', `Itinerary, tickets or passport stamps for your trip: ${r.label}.`]);

  const s21 = sec(all, '21');
  if (yes(s21, 'has21A', 'has21B', 'has21C', 'has21D', 'has21E'))
    add('health', '21', 'Names, addresses and phone numbers of the health care professionals and facilities involved, and the dates.');

  const s22 = sec(all, '22');
  if (yes(s22, 'has22_1', 'has22_2', 'has22_3'))
    add('police', '22', 'Court records for each offense or order: date, charge, court name and address, and the outcome.');
  for (const list of ['offenses22_1', 'offenses22_2']) perEntry('22', list, (r) => ['court', `Court record or final disposition for the offense: ${r.label}.`]);

  if (yes(sec(all, '23'), 'has23_7') || yes(sec(all, '24'), 'has24_3', 'has24_4'))
    add('treatment', '23', 'Names, addresses and dates of any drug or alcohol counseling or treatment providers.');

  const s25 = sec(all, '25');
  if (yes(s25, 'investigated', 'denied'))
    add('investigations', '25', 'Details of past background investigations or clearances: agency, clearance level and dates.');

  const s26 = sec(all, '26');
  if (yes(s26, 'bankruptcy')) add('bankruptcy', '26', 'Bankruptcy papers: court, docket number, dates and discharge.');
  perEntry('26', 'bankruptcies', (r) => ['papers', `Petition and discharge papers for the bankruptcy: ${r.label}.`]);
  if (yes(s26, 'taxes')) add('taxes', '26', 'IRS or state tax notices for the years involved, and any payment plan agreement.');
  perEntry('26', 'taxIssues', (r) => [
    'notice',
    `${str(r.entry.agency) || 'Tax'} notices${str(r.entry.year) ? ` for ${str(r.entry.year)}` : ''}, and proof of filing or payment or a payment plan.`,
  ]);
  if (yes(s26, 'delinquent', 'otherDebts', 'cardMisuse'))
    add('debts', '26', 'Statements for each problem debt: creditor, account number, amount, and what you have done to resolve it.');
  for (const list of ['delinquencies', 'otherDelinquencies'])
    perEntry('26', list, (r) => [
      'statement',
      `Latest statement, payoff letter or payment plan for ${str(r.entry.owedTo) || 'the debt'}${r.label && str(r.entry.owedTo) ? ` (${r.label})` : ''}.`,
    ]);

  if (yes(sec(all, '28'), 'civilActions')) add('civil', '28', 'Court records for each civil action: court, parties, dates and outcome.');
  perEntry('28', 'actions', (r) => ['court', `Court record for the civil action: ${r.label}.`]);

  return out;
}
