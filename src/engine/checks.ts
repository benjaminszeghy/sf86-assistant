/**
 * Consistency checks across sections: things an investigator is likely to
 * notice, such as the same person listed where the form says not to, or a
 * home abroad with no foreign travel. They are hints ("worth a second look"),
 * never errors: they do not change a section's status or the progress bar.
 *
 * To add a check, append a function to CHECKS. It gets the answers and returns
 * hints; read answers defensively, since any of them may be missing.
 */
import type { DateRangeValue, DateValue, Scope, SectionDef } from '../schema/types';
import { monthOf, toMonth } from './dates';
import { collectPeople, type Person, type PersonPlace } from './people';
import { jumpHref } from './walk';

export interface HintLink {
  label: string;
  href: string;
}

export interface Hint {
  /** Stable id, e.g. "same-person:16:jane|doe". */
  id: string;
  /** Sections this hint concerns; it is shown on each of their pages. */
  sections: string[];
  message: string;
  links: HintLink[];
}

export interface CheckInput {
  sections: SectionDef[];
  all: Record<string, Scope>;
  asOf: Date;
  people: Person[];
}

type Check = (input: CheckInput) => Hint[];

const sec = (all: Record<string, Scope>, id: string): Scope => all[id] ?? {};
const list = (scope: Scope, id: string): Scope[] => (Array.isArray(scope[id]) ? (scope[id] as Scope[]).filter((e) => e && typeof e === 'object') : []);
const placeLink = (p: PersonPlace): HintLink => ({ label: `Section ${p.sectionId}: ${p.role}`, href: jumpHref(p.sectionId, p.path) });

/* ---------- the same person in more than one place ---------- */

const SPOUSE = '17.spouseName';
const FORMER = '17.formerName';
const COHAB = '17.cohabName';
const RELATIVE = '18.name';
const REFERENCE = '16.name';
const RES_VERIFIER = '11.verifierName';
const FOREIGN_CONTACT = '19.name';
const FAMILY = new Set([SPOUSE, FORMER, COHAB, RELATIVE]);

const samePerson: Check = ({ people }) => {
  const hints: Hint[] = [];
  for (const person of people) {
    if (person.places.length < 2) continue;
    const at = (slot: string) => person.places.filter((p) => p.slot === slot);
    const others = (slot: string) => person.places.filter((p) => p.slot !== slot);
    const name = person.display;

    // Section 16: "Do not list your spouse, former spouse(s), other relatives, or anyone listed elsewhere on this form."
    const refs = at(REFERENCE);
    if (refs.length > 1) {
      hints.push({
        id: `same-person:16-twice:${person.key}`,
        sections: ['16'],
        message: `${name} is listed more than once in Section 16. The form asks for three different people.`,
        links: refs.map(placeLink),
      });
    }
    if (refs.length && others(REFERENCE).length) {
      const family = others(REFERENCE).some((p) => FAMILY.has(p.slot));
      hints.push({
        id: `same-person:16:${person.key}`,
        sections: ['16', ...new Set(others(REFERENCE).map((p) => p.sectionId))],
        message: family
          ? `${name} is in Section 16 and is also listed as family. Section 16 says not to list your spouse, former spouses or other relatives.`
          : `${name} is in Section 16 and also elsewhere on the form. Section 16 says not to list anyone listed elsewhere on this form.`,
        links: person.places.map(placeLink),
      });
    }

    // Section 11: "do not list your spouse, cohabitant or other relatives as the verifier".
    const verifier = at(RES_VERIFIER);
    const kin = person.places.filter((p) => p.slot === SPOUSE || p.slot === COHAB || p.slot === RELATIVE);
    if (verifier.length && kin.length) {
      hints.push({
        id: `same-person:11:${person.key}`,
        sections: ['11', ...new Set(kin.map((p) => p.sectionId))],
        message: `${name} is a residence verifier in Section 11 and is also listed as your ${kin[0].role.toLowerCase()}. Section 11 says not to list your spouse, cohabitant or other relatives as a verifier.`,
        links: [...verifier, ...kin].map(placeLink),
      });
    }

    // Section 19: foreign nationals "not previously listed in Section 18".
    const foreign = at(FOREIGN_CONTACT);
    const rel = at(RELATIVE);
    if (foreign.length && rel.length) {
      hints.push({
        id: `same-person:19:${person.key}`,
        sections: ['19', '18'],
        message: `${name} is in both Section 18 and Section 19. Section 19 is for people not already listed in Section 18, so relatives belong only in 18.`,
        links: [...rel, ...foreign].map(placeLink),
      });
    }

    // Spouse or cohabitant also entered as a relative in 18.
    const partner = person.places.filter((p) => p.slot === SPOUSE || p.slot === COHAB);
    if (partner.length && rel.length) {
      hints.push({
        id: `same-person:17-18:${person.key}`,
        sections: ['17', '18'],
        message: `${name} is in Section 17 as your ${partner[0].role.toLowerCase()} and also in Section 18. Section 18 has no spouse or partner type, so they usually belong in 17 only.`,
        links: [...partner, ...rel].map(placeLink),
      });
    }
  }
  return hints;
};

/* ---------- dates ---------- */

const HISTORY: { section: string; list: string; range: string; noun: string }[] = [
  { section: '11', list: 'residences', range: 'dates', noun: 'residence' },
  { section: '12', list: 'schools', range: 'dates', noun: 'school' },
  { section: '13A', list: 'activities', range: 'dates', noun: 'employment activity' },
];

const datesVsBirth: Check = ({ all, asOf }) => {
  const hints: Hint[] = [];
  const dob = toMonth(((sec(all, '2').dob ?? {}) as DateValue).value);
  const now = monthOf(asOf);
  for (const h of HISTORY) {
    const listId = h.list;
    list(sec(all, h.section), listId).forEach((e, i) => {
      const r = (e[h.range] ?? {}) as DateRangeValue;
      const from = toMonth(r.from);
      if (from === undefined) return;
      const link = { label: `Section ${h.section}: ${h.noun} #${i + 1}`, href: jumpHref(h.section, `${listId}.${i}.${h.range}`) };
      if (dob !== undefined && from < dob) {
        hints.push({
          id: `before-birth:${h.section}:${e._id}`,
          sections: [h.section, '2'],
          message: `${cap(h.noun)} #${i + 1} in Section ${h.section} starts before your date of birth in Section 2. One of the two dates is probably mistyped.`,
          links: [link],
        });
      }
      if (from > now) {
        hints.push({
          id: `future:${h.section}:${e._id}`,
          sections: [h.section],
          message: `${cap(h.noun)} #${i + 1} in Section ${h.section} starts in the future.`,
          links: [link],
        });
      }
    });
  }
  return hints;
};

/* ---------- foreign travel ---------- */

/** Whether a date range reaches into the last `years` years. */
const within = (r: DateRangeValue | undefined, asOf: Date, years: number) => {
  if (!r) return false;
  const end = r.present ? monthOf(asOf) : toMonth(r.to) ?? toMonth(r.from);
  return end !== undefined && end >= monthOf(asOf) - years * 12 + 1;
};

const abroadWithoutTravel: Check = ({ all, asOf }) => {
  if (sec(all, '20C').traveled !== 'no') return [];
  const hints: Hint[] = [];
  const res = list(sec(all, '11'), 'residences')
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => {
      const c = (e.address as { country?: string } | undefined)?.country;
      return c && c !== 'United States' && within(e.dates as DateRangeValue, asOf, 7);
    });
  if (res.length) {
    hints.push({
      id: 'abroad-no-travel:11',
      sections: ['20C', '11'],
      message:
        'Section 11 has a home outside the United States in the last seven years, but Section 20C says you have not traveled outside the U.S. in that time. Check whether that travel should be listed in 20C.',
      links: [
        ...res.map(({ i }) => ({ label: `Section 11: residence #${i + 1}`, href: jumpHref('11', `residences.${i}.address`) })),
        { label: 'Section 20C: travel question', href: jumpHref('20C', 'traveled') },
      ],
    });
  }
  const trips = list(sec(all, '10'), 'passports').flatMap((p, pi) =>
    p.usedForTravel === 'yes'
      ? list(p, 'trips')
          .map((t, ti) => ({ t, pi, ti }))
          .filter(({ t }) => within(t.dates as DateRangeValue, asOf, 7))
      : [],
  );
  if (trips.length) {
    hints.push({
      id: 'abroad-no-travel:10',
      sections: ['20C', '10'],
      message:
        'Section 10 lists trips on a foreign passport in the last seven years, but Section 20C says you have not traveled outside the U.S. in that time.',
      links: [
        ...trips.map(({ pi, ti }) => ({ label: `Section 10: passport #${pi + 1}, trip #${ti + 1}`, href: jumpHref('10', `passports.${pi}.trips.${ti}`) })),
        { label: 'Section 20C: travel question', href: jumpHref('20C', 'traveled') },
      ],
    });
  }
  return hints;
};

/* ---------- military service ---------- */

const MILITARY_ACTIVITY = ['military', 'guard'];

const militaryMismatch: Check = ({ all, asOf }) => {
  const hints: Hint[] = [];
  const s15 = sec(all, '15');
  const jobs = list(sec(all, '13A'), 'activities').map((e, i) => ({ e, i }));
  const militaryJobs = jobs.filter(({ e }) => MILITARY_ACTIVITY.includes(String(e.activity)));
  if (s15.servedUS === 'no' && militaryJobs.length) {
    hints.push({
      id: 'military:15-no',
      sections: ['15', '13A'],
      message: 'Section 13A lists active military duty or National Guard/Reserve, but Section 15 says you have never served in the U.S. Military.',
      links: [
        ...militaryJobs.map(({ i }) => ({ label: `Section 13A: employment activity #${i + 1}`, href: jumpHref('13A', `activities.${i}.activity`) })),
        { label: 'Section 15: service question', href: jumpHref('15', 'servedUS') },
      ],
    });
  }
  if (s15.servedUS === 'yes' && !militaryJobs.length) {
    const recent = list(s15, 'service')
      .map((e, i) => ({ e, i }))
      .filter(({ e }) => within(e.dates as DateRangeValue, asOf, 10));
    if (recent.length) {
      hints.push({
        id: 'military:13A-missing',
        sections: ['13A', '15'],
        message:
          'Section 15 has military service in the last ten years, but Section 13A has no active military duty or National Guard/Reserve entry. Military service counts as employment in 13A.',
        links: [
          ...recent.map(({ i }) => ({ label: `Section 15: period of service #${i + 1}`, href: jumpHref('15', `service.${i}.dates`) })),
          { label: 'Section 13A: employment activities', href: jumpHref('13A', 'activities') },
        ],
      });
    }
  }
  return hints;
};

/* ---------- in-laws ---------- */

const inLaws: Check = ({ all }) => {
  const status = sec(all, '17').status;
  if (status !== 'married' && status !== 'separated') return [];
  const types = sec(all, '18').relativeTypes;
  if (!Array.isArray(types) || !types.length) return [];
  if (types.includes('fatherInLaw') || types.includes('motherInLaw')) return [];
  return [
    {
      id: 'in-laws',
      sections: ['18', '17'],
      message:
        'Section 17 lists a current spouse or partner, but Section 18 has no father-in-law or mother-in-law. The form asks for every type of relative, living or deceased.',
      links: [{ label: 'Section 18: types of relatives', href: jumpHref('18', 'relativeTypes') }],
    },
  ];
};

export const CHECKS: Check[] = [samePerson, datesVsBirth, abroadWithoutTravel, militaryMismatch, inLaws];

export function runChecks(sections: SectionDef[], all: Record<string, Scope>, asOf: Date, people = collectPeople(sections, all, asOf)): Hint[] {
  const input: CheckInput = { sections, all, asOf, people };
  const out: Hint[] = [];
  for (const check of CHECKS) {
    try {
      out.push(...check(input));
    } catch {
      // A check must never break the page; skip it on unexpected data.
    }
  }
  return out;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
