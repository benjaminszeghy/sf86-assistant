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

function stub(id: string, title: string, group: SectionGroup, lookback?: string): SectionDef {
  return { id, title, group, lookback, fields: [], draft: true };
}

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
  stub('12', 'Where You Went to School', 'History', '10 years'),
  stub('13A', 'Employment Activities', 'History', '10 years'),
  stub('13B', 'Former Federal Service', 'History', 'Ever'),
  stub('13C', 'Employment Record', 'History', '7 years'),
  stub('14', 'Selective Service Record', 'History'),
  stub('15', 'Military History', 'History', 'Ever'),
  stub('16', 'People Who Know You Well', 'History', '7 years'),
  stub('17', 'Marital/Relationship Status', 'Family and contacts'),
  stub('18', 'Relatives', 'Family and contacts'),
  stub('19', 'Foreign Contacts', 'Family and contacts', '7 years'),
  stub('20A', 'Foreign Activities', 'Foreign activities', 'Ever'),
  stub('20B', 'Foreign Business, Professional Activities, and Foreign Government Contacts', 'Foreign activities', '7 years'),
  stub('20C', 'Foreign Travel', 'Foreign activities', '7 years'),
  stub('21', 'Psychological and Emotional Health', 'Conduct, health and finances', 'Ever'),
  stub('22', 'Police Record', 'Conduct, health and finances', '7 years'),
  stub('23', 'Illegal Use of Drugs and Drug Activity', 'Conduct, health and finances', '7 years'),
  stub('24', 'Use of Alcohol', 'Conduct, health and finances', '7 years'),
  stub('25', 'Investigations and Clearance Record', 'Conduct, health and finances', 'Ever'),
  stub('26', 'Financial Record', 'Conduct, health and finances', '7 years'),
  stub('27', 'Use of Information Technology Systems', 'Conduct, health and finances', '7 years'),
  stub('28', 'Involvement in Non-Criminal Court Actions', 'Conduct, health and finances', '10 years'),
  stub('29', 'Association Record', 'Conduct, health and finances', 'Ever'),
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
