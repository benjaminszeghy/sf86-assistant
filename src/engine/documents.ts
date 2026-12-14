/**
 * "Documents to gather": a checklist built from your answers, so you know what
 * to have at hand before typing into e-App. Item ids are stored (in
 * settings.gathered) when ticked, so never rename an id; add new ones freely.
 */
import type { Scope } from '../schema/types';

export interface DocItem {
  id: string;
  text: string;
  /** Section it supports, for the link back. */
  sectionId: string;
  /** Optional field path inside that section to jump to. */
  path?: string;
}

const sec = (all: Record<string, Scope>, id: string): Scope => all[id] ?? {};
const yes = (scope: Scope, ...ids: string[]) => ids.some((id) => scope[id] === 'yes');
const entries = (scope: Scope, id: string): Scope[] => (Array.isArray(scope[id]) ? (scope[id] as Scope[]) : []);
const foreignPlace = (v: unknown) => {
  const c = (v as { country?: string } | undefined)?.country;
  return !!c && c !== 'United States';
};

export function documentsToGather(all: Record<string, Scope>): DocItem[] {
  const out: DocItem[] = [];
  const add = (id: string, sectionId: string, text: string, path?: string) => out.push({ id, sectionId, text, path });

  add('always:residences', '11', 'Addresses and move-in/move-out months for every home in the last 10 years, plus someone who knew you at each home in the last 3 years.');
  add('always:employment', '13A', 'Employer names, addresses and phone numbers, your job titles, and supervisor names and contact details for the last 10 years.');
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

  if (yes(sec(all, '12'), 'attendedLast10', 'degreeOver10'))
    add('schools', '12', 'School names, addresses and attendance dates, and the month each degree or diploma was awarded (a transcript helps).');

  const s14 = sec(all, '14');
  if (yes(s14, 'bornMaleAfter1959') && s14.registered !== 'no')
    add('selective-service', '14', 'Your Selective Service registration number (look it up at sss.gov).', 'registrationNumber');

  if (yes(sec(all, '15'), 'servedUS')) add('military', '15', 'Your DD-214 or other service records: service number, dates, and type of discharge.');

  const s17 = sec(all, '17');
  if (s17.status === 'married' || s17.status === 'separated') {
    add('spouse', '17', "Your marriage date and place, and your spouse's or partner's date and place of birth.");
    if (foreignPlace(s17.spousePob)) add('spouse:docs', '17', "Your spouse's or partner's citizenship or residence documents and their numbers.");
  }
  if (entries(s17, 'formerSpouses').length) add('former-spouses', '17', 'Divorce, dissolution or annulment records: dates and where each record is kept.', 'formerSpouses');

  if (entries(sec(all, '18'), 'relatives').some((r) => foreignPlace(r.pob)))
    add('relatives:foreign', '18', 'Citizenship or residence documents for relatives born outside the United States (ask them for the document numbers).', 'relatives');

  const s20A = sec(all, '20A');
  if (yes(s20A, 'hasInterests', 'hasControlled', 'hasRealEstate', 'hasBenefits', 'hasSupport'))
    add('foreign-financial', '20A', 'Statements for foreign financial interests, property or benefits, with approximate values in U.S. dollars.');

  const s20C = sec(all, '20C');
  if (yes(s20C, 'traveled') && s20C.solelyGov !== 'yes')
    add('travel', '20C', 'Countries and dates of every trip abroad in the last 7 years (old itineraries, booking emails and passport stamps help).', 'trips');

  const s21 = sec(all, '21');
  if (yes(s21, 'has21A', 'has21B', 'has21C', 'has21D', 'has21E'))
    add('health', '21', 'Names, addresses and phone numbers of the health care professionals and facilities involved, and the dates.');

  const s22 = sec(all, '22');
  if (yes(s22, 'has22_1', 'has22_2', 'has22_3'))
    add('police', '22', 'Court records for each offense or order: date, charge, court name and address, and the outcome.');

  if (yes(sec(all, '23'), 'has23_7') || yes(sec(all, '24'), 'has24_3', 'has24_4'))
    add('treatment', '23', 'Names, addresses and dates of any drug or alcohol counseling or treatment providers.');

  const s25 = sec(all, '25');
  if (yes(s25, 'investigated', 'denied'))
    add('investigations', '25', 'Details of past background investigations or clearances: agency, clearance level and dates.');

  const s26 = sec(all, '26');
  if (yes(s26, 'bankruptcy')) add('bankruptcy', '26', 'Bankruptcy papers: court, docket number, dates and discharge.');
  if (yes(s26, 'taxes')) add('taxes', '26', 'IRS or state tax notices for the years involved, and any payment plan agreement.');
  if (yes(s26, 'delinquent', 'otherDebts', 'cardMisuse'))
    add('debts', '26', 'Statements for each problem debt: creditor, account number, amount, and what you have done to resolve it.');

  if (yes(sec(all, '28'), 'civilActions')) add('civil', '28', 'Court records for each civil action: court, parties, dates and outcome.');

  return out;
}
