/**
 * Registry of every SF-86 section, in form order. Sections marked `draft` are
 * placeholders: they appear in the side tabs but are not counted in progress
 * until their questions are written. To build one, replace its stub with a
 * full SectionDef in its own file (see s11-residence.ts for a worked example).
 */
import type { SectionDef, SectionGroup } from '../schema/types';
import { s01, s02, s03, s04 } from './s01-04-identity';
import { s05 } from './s05-other-names';
import { s06 } from './s06-identifying-info';
import { s07 } from './s07-contact-info';
import { s08 } from './s08-us-passport';
import { s09 } from './s09-citizenship';
import { s10 } from './s10-dual-citizenship';
import { s11 } from './s11-residence';
import { s12 } from './s12-schools';
import { s13A } from './s13a-employment';
import { s13B } from './s13b-former-federal';
import { s13C } from './s13c-employment-record';
import { s14 } from './s14-selective-service';
import { s15 } from './s15-military';
import { s16 } from './s16-people';
import { s17 } from './s17-marital';
import { s18 } from './s18-relatives';
import { s19 } from './s19-foreign-contacts';
import { s20A } from './s20A-foreign-activities';
import { s20B } from './s20B-foreign-business';
import { s20C } from './s20C-foreign-travel';
import { s21 } from './s21-psychological-health';
import { s22 } from './s22-police-record';
import { s23 } from './s23-illegal-drugs';
import { s24 } from './s24-alcohol';
import { s25 } from './s25-investigations';
import { s26 } from './s26-financial';
import { s27 } from './s27-it-systems';
import { s28 } from './s28-civil-court';
import { s29 } from './s29-associations';

export const sections: SectionDef[] = [
  s01,
  s02,
  s03,
  s04,
  s05,
  s06,
  s07,
  s08,
  s09,
  s10,
  s11,
  s12,
  s13A,
  s13B,
  s13C,
  s14,
  s15,
  s16,
  s17,
  s18,
  s19,
  s20A,
  s20B,
  s20C,
  s21,
  s22,
  s23,
  s24,
  s25,
  s26,
  s27,
  s28,
  s29,
];

export const GROUPS: SectionGroup[] = [
  'Identity',
  'History',
  'Family and contacts',
  'Foreign activities',
  'Conduct, health and finances',
];

export function sectionById(id: string): SectionDef | undefined {
  return sections.find((s) => s.id === id);
}
