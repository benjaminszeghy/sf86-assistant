/**
 * Research-based background for each section: why the government asks, which
 * National Security Adjudicative Guideline (SEAD 4, effective June 8, 2017)
 * the answers feed, and practical tips. Shown under the form's own
 * instructions on each section page. Keep claims tied to the cited sources.
 */

export interface Source {
  title: string;
  url: string;
}

export interface Background {
  /** Why the question is asked, in plain words. */
  why: string;
  /** SEAD 4 guideline(s) the answers relate to, e.g. "B. Foreign Influence". */
  guidelines?: string[];
  /** Practical tips for answering. */
  tips?: string[];
  sources?: Source[];
}

export const SEAD4: Source = {
  title: 'SEAD 4, National Security Adjudicative Guidelines (2017)',
  url: 'https://sgp.fas.org/othergov/intel/sead-4.pdf',
};
export const WHOLE_PERSON: Source = {
  title: 'DCSA: the whole-person concept (fact sheet)',
  url: 'https://www.dcsa.mil/Portals/91/Documents/pv/DODCAF/DOD_CAF_Whole_Person_Factsheet_042021.pdf',
};
export const SEAD3: Source = {
  title: 'SEAD 3, Reporting Requirements for Personnel with Access to Classified Information',
  url: 'https://sgp.fas.org/othergov/intel/sead-3-imp.pdf',
};
export const SF86_PDF: Source = { title: 'SF-86 (OPM, Revised November 2016)', url: 'https://www.opm.gov/forms/pdf_fill/sf86.pdf' };

const CANDOR =
  'Under Guideline E (Personal Conduct), leaving something out or misstating it is often a bigger problem than the underlying fact. Disclose, then explain.';

export const BACKGROUND: Record<string, Background> = {
  '1': {
    why: 'Your name is how investigators match you to records: credit, criminal, education, employment and prior investigations.',
    tips: ['Use your full legal name as on your passport or birth certificate.', 'Other names, including maiden names and nicknames, go in Section 5.'],
    sources: [SF86_PDF],
  },
  '2': { why: 'Date of birth is a primary identifier for record checks and sets the "since your 18th birthday" limit for history sections.', sources: [SF86_PDF] },
  '3': { why: 'Place of birth is used to confirm identity and citizenship. Have your birth certificate or Consular Report of Birth Abroad handy.', sources: [SF86_PDF] },
  '4': {
    why: 'The SSN identifies records unique to you. The form says disclosure is not mandatory, but leaving it out may prevent or delay your investigation.',
    sources: [SF86_PDF],
  },
  '5': {
    why: 'Records filed under other names (maiden name, former married names, aliases, nicknames) are only found if you list those names.',
    tips: ['Include nicknames you used on official records, and names used only for a period of time.', 'Give approximate dates with "Est." if unsure.'],
    sources: [SF86_PDF],
  },
  '6': { why: 'Physical description helps confirm identity during the investigation and interview.' },
  '7': { why: 'The investigator uses these to schedule your interview and follow up. Make sure at least one number reaches you directly.' },
  '8': {
    why: 'U.S. passport data helps confirm citizenship and foreign travel history.',
    tips: ['Use the most recent passport you hold, current or expired. The number is on the data page.'],
    sources: [SF86_PDF],
  },
  '9': {
    why: 'Citizenship status and documents determine eligibility and which records are checked. The form notes you may be asked to show naturalization or alien registration documents at your interview.',
    tips: ['Gather your naturalization certificate, Certificate of Citizenship or FS-240 before you start.'],
    sources: [SF86_PDF],
  },
  '10': {
    why: 'Foreign citizenship and passports relate to Guideline C. SEAD 4 says holding another citizenship is not, by itself, disqualifying without an objective conflict or attempt at concealment.',
    guidelines: ['C. Foreign Preference', 'B. Foreign Influence'],
    tips: ['List every foreign passport ever issued, even expired ones, and every trip you made using it.', CANDOR],
    sources: [SEAD4],
  },
  '11': {
    why: 'Investigators verify where you lived, often by contacting the people you list for the last 3 years. Unexplained gaps slow the investigation.',
    tips: [
      'Work backward from today. Use "Est." for dates you are unsure of; a reasonable estimate beats a gap.',
      'List college housing, military housing and long stays abroad. Temporary stays under 90 days that were not your permanent or mailing address can be left out.',
      'Tell your verifiers they may be contacted.',
    ],
    sources: [SF86_PDF],
  },
  '12': {
    why: 'Schools are verified directly. Degrees more than 10 years old are still listed because they are part of your record.',
    tips: ['For online schools, give the address where records are kept.', 'Have your transcript or diploma dates handy.'],
    sources: [SF86_PDF],
  },
  '13A': {
    why: 'Employment is the backbone of the investigation: supervisors and records are checked for the whole 10 years, and periods of unemployment must be listed too.',
    guidelines: ['E. Personal Conduct (13A.5 departures and discipline)'],
    tips: [
      'Unemployment, self-employment and short jobs all count; each needs dates and someone who can verify.',
      'Each military duty station, and each different physical address for the same employer, is its own entry.',
      CANDOR,
    ],
    sources: [SF86_PDF, SEAD4],
  },
  '13B': { why: 'Prior federal civilian service lets investigators find your earlier personnel and security records.' },
  '13C': {
    why: 'Firings, quitting under threat of firing, and workplace discipline relate to Guideline E (Personal Conduct).',
    guidelines: ['E. Personal Conduct'],
    tips: [CANDOR],
    sources: [SEAD4],
  },
  '14': { why: 'The form asks men born after December 31, 1959 about Selective Service registration. Look up your registration number at sss.gov if you need it.' },
  '15': {
    why: 'Military service records, discharges and disciplinary actions are checked. Service in a foreign military or government relates to foreign preference and influence.',
    guidelines: ['J. Criminal Conduct (courts-martial)', 'C. Foreign Preference', 'B. Foreign Influence'],
    tips: ['Have your DD-214 handy for dates and discharge type.'],
    sources: [SEAD4],
  },
  '16': {
    why: 'References give investigators a picture of you outside work, school and home. Together they must cover at least the last 7 years.',
    tips: ['Do not list relatives or anyone listed elsewhere on the form.', 'Pick people who will answer, and let them know an investigator may call.'],
    sources: [SF86_PDF],
  },
  '17': {
    why: 'The form notes that federal agency record checks may be run on your spouse or partner and cohabitants. A foreign-born spouse or cohabitant can also relate to Guideline B.',
    guidelines: ['B. Foreign Influence'],
    sources: [SF86_PDF, SEAD4],
  },
  '18': {
    why: 'Relatives abroad or foreign-born relatives relate to Guideline B: the concern is whether ties could be used to pressure you, not the ties themselves.',
    guidelines: ['B. Foreign Influence'],
    tips: ['List every relative of each type checked, living or deceased, as the form instructs.'],
    sources: [SEAD4],
  },
  '19': {
    why: 'Close or continuing contacts with foreign nationals relate to Guideline B (Foreign Influence). Having foreign friends is common; what matters is the potential for pressure or divided loyalty, and being forthcoming.',
    guidelines: ['B. Foreign Influence'],
    tips: ['"Close and/or continuing contact" means people you are bound to by affection, influence, common interests or obligation, not passing acquaintances.', CANDOR],
    sources: [SEAD4],
  },
  '20A': {
    why: 'Foreign financial interests, property and benefits relate to Guidelines B and C, because they can create pressure points or divided interests.',
    guidelines: ['B. Foreign Influence', 'C. Foreign Preference'],
    sources: [SEAD4],
  },
  '20B': {
    why: 'Foreign business, job offers, conferences, government contacts and foreign voting relate to foreign influence and preference, and to outside activities that could conflict with security duties.',
    guidelines: ['B. Foreign Influence', 'C. Foreign Preference', 'L. Outside Activities'],
    sources: [SEAD4],
  },
  '20C': {
    why: 'Foreign travel relates to Guideline B. The incident questions (questioning, police encounters, contact by intelligence services) are what investigators focus on.',
    guidelines: ['B. Foreign Influence'],
    tips: [
      'Check old passports, airline accounts and photos to rebuild dates. Use "Est." where needed.',
      'Once you hold a clearance, SEAD 3 adds ongoing reporting of foreign travel.',
    ],
    sources: [SEAD4, SEAD3],
  },
  '21': {
    why: 'Relates to Guideline I (Psychological Conditions). SEAD 4 states that no negative inference may be drawn solely from seeking mental health counseling, and the form encourages people who would benefit from care to seek it.',
    guidelines: ['I. Psychological Conditions'],
    sources: [SEAD4, SF86_PDF],
  },
  '22': {
    why: 'Relates to Guideline J (Criminal Conduct). Adjudicators weigh seriousness, recency, circumstances and rehabilitation (the whole-person concept).',
    guidelines: ['J. Criminal Conduct'],
    tips: ['Report charges even if they were dismissed or expunged where the question asks about them. Read each question\'s time frame carefully.', CANDOR],
    sources: [SEAD4, WHOLE_PERSON],
  },
  '23': {
    why: 'Relates to Guideline H (Drug Involvement and Substance Misuse). Adjudicators consider how recent and frequent use was and whether there is a clear intent not to use in the future.',
    guidelines: ['H. Drug Involvement and Substance Misuse'],
    tips: [
      'In 2026 the Justice Department moved FDA-approved and state-licensed medical marijuana products to Schedule III, but non-medical marijuana use is still illegal under federal law. Report it here even where your state allows it, and ask your security office how to handle medical use.',
      CANDOR,
    ],
    sources: [
      SEAD4,
      { title: 'ClearanceJobs: marijuana reclassification and security clearances (April 2026)', url: 'https://news.clearancejobs.com/2026/04/26/marijuana-reclassification-and-security-clearances-have-any-rules-changed/' },
      { title: 'DEA: marijuana rescheduling regulatory actions', url: 'https://www.dea.gov/marijuana-rescheduling' },
    ],
  },
  '24': {
    why: 'Relates to Guideline G (Alcohol Consumption). Seeking counseling or treatment and sustained changes count in your favor under the whole-person concept.',
    guidelines: ['G. Alcohol Consumption'],
    sources: [SEAD4, WHOLE_PERSON],
  },
  '25': {
    why: 'Prior investigations and clearances can speed up your case through reciprocity, and past denials or revocations relate to Guideline E.',
    guidelines: ['E. Personal Conduct'],
    tips: ['Note the agency and approximate date of any prior investigation; an administrative downgrade is not a revocation.'],
    sources: [SEAD4],
  },
  '26': {
    why: 'Relates to Guideline F (Financial Considerations): not meeting obligations may suggest poor self-control or vulnerability to pressure. Showing what you are doing to resolve debts matters.',
    guidelines: ['F. Financial Considerations'],
    tips: ['Pull your free credit reports before you start so amounts and dates match what investigators will see.', 'The form warns a credit freeze can block your investigation; plan to lift it.'],
    sources: [SEAD4, SF86_PDF],
  },
  '27': {
    why: 'Relates to Guideline M (Use of Information Technology): following IT rules shows you can be trusted with sensitive systems.',
    guidelines: ['M. Use of Information Technology'],
    sources: [SEAD4],
  },
  '28': {
    why: 'Civil court actions show up in public records; listing them lets you explain the context before an investigator asks.',
    guidelines: ['E. Personal Conduct', 'F. Financial Considerations'],
    sources: [SEAD4],
  },
  '29': {
    why: 'Relates to Guideline A (Allegiance to the United States).',
    guidelines: ['A. Allegiance to the United States'],
    sources: [SEAD4],
  },
};
