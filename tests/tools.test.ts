import { describe, expect, it } from 'vitest';
import { sections } from '../src/sections';
import { collectPeople, nameKey } from '../src/engine/people';
import { runChecks } from '../src/engine/checks';
import { documentsToGather } from '../src/engine/documents';
import { collectNotes } from '../src/store/notes';
import { evaluateSection } from '../src/engine/completion';
import { schemaProblems, conformAnswers } from '../src/store/compat';
import { buildExport, emptyState, loadState, parseImport, saveState } from '../src/store/persistence';
import { backupDue } from '../src/ui/Backup';
import type { Scope } from '../src/schema/types';

const asOf = new Date(2026, 11, 14);
const jane = { first: 'Jane', last: 'Doe' };

function memStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

describe('contacts', () => {
  it('collects people from every section, skips your own names, and merges the same name', () => {
    const all: Record<string, Scope> = {
      '1': { fullName: { first: 'Me', last: 'Myself' } },
      '16': { people: [{ _id: 'a', name: { ...jane, middle: 'Q' }, email: 'jane@example.com' }] },
      '18': { relativeTypes: ['sister'], relatives: [{ _id: 'b', type: 'sister', name: { first: ' jane', last: 'DOE' } }] },
    };
    const people = collectPeople(sections, all, asOf);
    expect(people.map((p) => p.display)).toEqual(['Jane Q Doe']);
    const [p] = people;
    expect(p.places.map((x) => x.slot)).toEqual(['16.name', '18.name']);
    expect(p.places[1].role).toBe('Sister');
    expect(p.places[0].contact).toEqual([{ label: 'Email', text: 'jane@example.com' }]);
    expect(p.places[0].path).toBe('people.0.name');
  });

  it('never merges names missing a first or last name', () => {
    expect(nameKey({ last: 'Doe' })).toBeUndefined();
    const all = { '16': { people: [{ _id: 'a', name: { last: 'Doe' } }, { _id: 'b', name: { last: 'Doe' } }] } };
    expect(collectPeople(sections, all, asOf)).toHaveLength(2);
  });
});

describe('consistency checks', () => {
  const ids = (all: Record<string, Scope>) => runChecks(sections, all, asOf).map((h) => h.id.split(':').slice(0, 2).join(':'));

  it('flags a reference who is also a relative', () => {
    const all = {
      '16': { people: [{ _id: 'a', name: jane }] },
      '18': { relatives: [{ _id: 'b', type: 'sister', name: jane }] },
    };
    const hints = runChecks(sections, all, asOf);
    expect(hints.map((h) => h.id)).toContain('same-person:16:jane|doe');
    expect(hints[0].message).toMatch(/relatives/);
    expect(hints[0].links.map((l) => l.href)).toEqual(['#/section/16?at=people.0.name', '#/section/18?at=relatives.0.name']);
  });

  it('flags a reference listed elsewhere, and the same reference twice', () => {
    expect(ids({ '16': { people: [{ _id: 'a', name: jane }, { _id: 'b', name: jane }] } })).toEqual(['same-person:16-twice']);
    const all = { '16': { people: [{ _id: 'a', name: jane }] }, '13A': { activities: [{ _id: 'c', activity: 'nongov', supervisorName: jane }] } };
    expect(ids(all)).toEqual(['same-person:16']);
  });

  it('flags a relative as a residence verifier, and a relative listed as a foreign contact', () => {
    const recent = { from: '2024-01', present: true };
    expect(
      ids({ '11': { residences: [{ _id: 'r', dates: recent, verifierName: jane }] }, '18': { relatives: [{ _id: 'b', name: jane }] } }),
    ).toEqual(['same-person:11']);
    expect(ids({ '19': { hasContacts: 'yes', contacts: [{ _id: 'c', name: jane }] }, '18': { relatives: [{ _id: 'b', name: jane }] } })).toEqual([
      'same-person:19',
    ]);
  });

  it('ignores names in hidden questions', () => {
    // The verifier only shows for residences in the last 3 years.
    const old = { from: '2010-01', to: '2012-01' };
    expect(ids({ '11': { residences: [{ _id: 'r', dates: old, verifierName: jane }] }, '18': { relatives: [{ _id: 'b', name: jane }] } })).toEqual([]);
  });

  it('flags dates before birth and in the future', () => {
    const all = {
      '2': { dob: { value: '1990-05-01' } },
      '11': { residences: [{ _id: 'r', dates: { from: '1989-01', to: '2027-01' } }, { _id: 's', dates: { from: '2027-06', present: true } }] },
    };
    expect(ids(all)).toEqual(['before-birth:11', 'future:11']);
  });

  it('flags a home abroad with no foreign travel, and military jobs with no service', () => {
    expect(
      ids({ '20C': { traveled: 'no' }, '11': { residences: [{ _id: 'r', dates: { from: '2022-01', present: true }, address: { country: 'Germany' } }] } }),
    ).toEqual(['abroad-no-travel:11']);
    expect(ids({ '15': { servedUS: 'no' }, '13A': { activities: [{ _id: 'a', activity: 'military' }] } })).toEqual(['military:15-no']);
    expect(ids({ '15': { servedUS: 'yes', service: [{ _id: 's', dates: { from: '2020-01', to: '2024-01' } }] } })).toEqual(['military:13A-missing']);
  });

  it('is quiet on empty answers and on malformed data', () => {
    expect(runChecks(sections, {}, asOf)).toEqual([]);
    expect(() => runChecks(sections, { '11': { residences: 'oops' }, '16': { people: [null, 3] } } as never, asOf)).not.toThrow();
  });
});

describe('documents to gather', () => {
  it('starts with the basics and adds items from answers', () => {
    const base = documentsToGather({}).map((d) => d.id);
    expect(base).toContain('always:credit');
    const more = documentsToGather({ '8': { hasPassport: 'yes' }, '9': { status: 'naturalized' }, '15': { servedUS: 'yes' } }).map((d) => d.id);
    expect(more).toEqual(expect.arrayContaining(['passport:us', 'citizenship:naturalized', 'military']));
  });

  it('has unique ids', () => {
    const all = {
      '8': { hasPassport: 'yes' }, '10': { hasForeignPassport: 'yes' }, '12': { attendedLast10: 'yes' }, '14': { bornMaleAfter1959: 'yes' },
      '15': { servedUS: 'yes' }, '17': { status: 'married', spousePob: { country: 'France' }, formerSpouses: [{ _id: 'f' }] },
      '20C': { traveled: 'yes' }, '22': { has22_1: 'yes' }, '26': { bankruptcy: 'yes', taxes: 'yes', delinquent: 'yes' }, '28': { civilActions: 'yes' },
    };
    const list = documentsToGather(all).map((d) => d.id);
    expect(new Set(list).size).toBe(list.length);
  });
});

describe('notes', () => {
  const all: Record<string, Scope> = {
    '11': {
      _note: { text: 'Ask Mom about 2015' },
      'residences:note': { flagged: true },
      residences: [{ _id: 'r1', _note: { text: 'Dorm' }, 'dates:note': { flagged: true, text: 'Check lease' }, dates: { from: '2020-01' } }],
    },
  };

  it('collects notes on sections, lists, entries and fields', () => {
    const notes = collectNotes(sections, all, asOf);
    expect(notes.map((n) => [n.label.split(':')[0], n.path, n.note.flagged])).toEqual([
      ['Whole section', '', false],
      ['Residences', 'residences', true],
      ['Residence #1', 'residences.0', false],
      ['Dates of residence', 'residences.0.dates', true],
    ]);
  });

  it('includes notes on groups', () => {
    const notes = collectNotes(sections, { '7': { 'phones:note': { text: 'Use cell' } } }, asOf);
    expect(notes.map((n) => [n.path, n.scopePath, n.key])).toEqual([['phones', ['7'], 'phones:note']]);
  });

  it('do not count toward progress', () => {
    const empty = evaluateSection(sections.find((s) => s.id === '5')!, {}, { asOf, trusted: false });
    const withNote = evaluateSection(sections.find((s) => s.id === '5')!, { '5': { 'hasOtherNames:note': { flagged: true }, _note: { text: 'x' } } }, { asOf, trusted: false });
    expect(withNote.status).toBe(empty.status);
  });

  it('are not schema problems and survive storage and download round trips', () => {
    expect(schemaProblems(all, sections)).toEqual([]);
    expect(conformAnswers(all, sections)).toEqual(all);
    const storage = memStorage();
    saveState({ ...emptyState(), answers: all }, sections, storage);
    expect(loadState(storage, sections).answers).toEqual(all);
    const file = buildExport({ ...emptyState(), answers: all }, sections, false);
    expect(parseImport(JSON.stringify(file), sections).answers).toEqual(all);
  });
});

describe('settings round trip', () => {
  it('keeps unknown settings from newer versions in storage', () => {
    const storage = memStorage();
    storage.setItem('sf86-assistant:v1', JSON.stringify({ schemaVersion: 1, settings: { trusted: false, futureThing: 7 }, answers: {} }));
    const state = loadState(storage, sections);
    saveState(state, sections, storage);
    expect(JSON.parse(storage.getItem('sf86-assistant:v1')!).settings.futureThing).toBe(7);
  });

  it('carries gathered documents in downloads', () => {
    const file = buildExport({ ...emptyState(), settings: { trusted: false, gathered: ['always:credit'] } }, sections, false);
    expect(parseImport(JSON.stringify(file), sections).settings?.gathered).toEqual(['always:credit']);
  });
});

describe('backup reminder', () => {
  const now = Date.parse('2026-12-14T12:00:00Z');
  const base = { ...emptyState(), answers: { '1': { fullName: jane } } };
  it('waits two days after the first answer, then reminds until a download', () => {
    const state = { ...base, savedAt: '2026-12-14T11:00:00Z', settings: { trusted: false, startedAt: '2026-12-13T12:00:00Z' } };
    expect(backupDue(state, now)).toBe(false);
    expect(backupDue({ ...state, settings: { ...state.settings, startedAt: '2026-12-10T12:00:00Z' } }, now)).toBe(true);
  });
  it('stays quiet when nothing changed since the last download, or while snoozed', () => {
    const settings = { trusted: false, startedAt: '2026-12-01T00:00:00Z', lastBackupAt: '2026-12-05T00:00:00Z' };
    expect(backupDue({ ...base, savedAt: '2026-12-04T00:00:00Z', settings }, now)).toBe(false);
    expect(backupDue({ ...base, savedAt: '2026-12-14T00:00:00Z', settings }, now)).toBe(true);
    expect(backupDue({ ...base, savedAt: '2026-12-14T00:00:00Z', settings: { ...settings, backupSnoozeUntil: '2026-12-15T00:00:00Z' } }, now)).toBe(false);
  });
  it('ignores saves caused only by settings changes after a download', () => {
    // Downloading updates settings, which autosaves a moment later; that must not count as a change.
    const settings = { trusted: false, startedAt: '2026-12-01T00:00:00Z', changedAt: '2026-12-04T23:00:00Z', lastBackupAt: '2026-12-05T00:00:00Z' };
    expect(backupDue({ ...base, savedAt: '2026-12-05T00:00:01Z', settings }, now)).toBe(false);
    expect(backupDue({ ...base, savedAt: '2026-12-14T00:00:00Z', settings: { ...settings, changedAt: '2026-12-13T00:00:00Z' } }, now)).toBe(true);
  });
  it('never shows with no answers', () => {
    expect(backupDue({ ...emptyState(), savedAt: '2026-12-01T00:00:00Z' }, now)).toBe(false);
  });
});

describe('documents per entry', () => {
  const all: Record<string, Scope> = {
    '11': {
      residences: [
        { _id: 'r1', type: 'rented', address: { street: '123 Xyz Ave', city: 'Denver', state: 'CO' } },
        { _id: 'r2', type: 'owned', address: { street: '3 Foobar', city: 'Austin', state: 'TX' } },
        { _id: 'r3', address: { street: '91 2nd St', city: 'Berlin', country: 'Germany' } },
      ],
    },
    '13A': { activities: [{ _id: 'j1', activity: 'nongov', employerName: 'Acme' }, { _id: 'j2', activity: 'unemployment' }] },
    '20C': { traveled: 'no', trips: [{ _id: 't1', country: 'France' }] },
  };
  const docs = documentsToGather(all, sections, asOf);

  it('names each home, with the record that fits how you lived there', () => {
    const homes = docs.filter((d) => d.sectionId === '11' && d.perEntry);
    expect(homes.map((d) => d.text)).toEqual([
      'Lease or rent receipts for 123 Xyz Ave, Denver, CO.',
      'Deed, mortgage statement or property tax bill for 3 Foobar, Austin, TX.',
      'Something showing you lived at 91 2nd St, Berlin, Germany and when, such as a lease, utility bill or mail.',
    ]);
    expect(homes.map((d) => d.id)).toEqual(['11:residences:r1:rented', '11:residences:r2:owned', '11:residences:r3:proof']);
    expect(homes[0].path).toBe('residences.0');
  });

  it('adds jobs but not unemployment, and skips lists hidden by a NO gate', () => {
    expect(docs.filter((d) => d.sectionId === '13A' && d.perEntry).map((d) => d.text)).toEqual([
      'Offer letter, pay stub or W-2 from Acme, to confirm dates and title.',
    ]);
    expect(docs.some((d) => d.sectionId === '20C')).toBe(false);
  });

  it('keeps an entry item id when the entry is edited', () => {
    const edited = structuredClone(all);
    (edited['11'].residences as Scope[])[0].address = { street: '124 Xyz Ave', city: 'Denver', state: 'CO' };
    expect(documentsToGather(edited, sections, asOf).find((d) => d.text.includes('124'))?.id).toBe('11:residences:r1:rented');
  });
});

describe('contacts heads-up', () => {
  it('travels with downloads', () => {
    const file = buildExport({ ...emptyState(), settings: { trusted: false, contacted: ['jane|doe'] } }, sections, false);
    expect(parseImport(JSON.stringify(file), sections).settings?.contacted).toEqual(['jane|doe']);
  });
});
