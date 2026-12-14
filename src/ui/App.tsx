import { useEffect, useMemo, useState } from 'preact/hooks';
import { evaluateSection, overallProgress, type SectionReport } from '../engine/completion';
import { sectionById, sections } from '../sections';
import { useAppState } from '../store/store';
import { AboutPage, PrivacyNotice, ReviewPage } from './Pages';
import { HomePage } from './HomePage';
import { SectionPage } from './SectionPage';
import { SideNav } from './SideNav';
import { TopBar } from './TopBar';
import { BackupReminder } from './Backup';
import { NotesPage } from './Notes';
import { ContactsPage } from './Contacts';
import { DocumentsPage } from './Documents';
import { collectNotes } from '../store/notes';
import { collectPeople } from '../engine/people';
import { runChecks } from '../engine/checks';
import { documentsToGather } from '../engine/documents';

function routeFromHash(): string {
  const h = location.hash;
  const m = /^#\/section\/([\w]+)/.exec(h);
  if (m && sectionById(m[1])) return m[1];
  const page = h.replace(/^#\//, '').split('?')[0];
  if (PAGES.includes(page)) return page;
  return 'home';
}

/** Tool pages reachable from the side nav, besides the sections. */
const PAGES = ['review', 'about', 'notes', 'contacts', 'documents'];

/** "#/section/11?at=residences.2.address" -> "residences.2.address". */
function targetFromHash(): string | undefined {
  const m = /[?&]at=([^&]+)/.exec(location.hash);
  return m ? decodeURIComponent(m[1]) : undefined;
}

function parseAsOf(v?: string): Date {
  if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date();
}

export function App() {
  const state = useAppState();
  const [route, setRoute] = useState(routeFromHash);
  // A jump target inside a section; n changes on every jump so the same link works twice.
  const [jump, setJump] = useState(() => ({ at: targetFromHash(), n: 0 }));
  // Mobile: drawer open. Desktop: side nav collapsed.
  const [navOpen, setNavOpen] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const toggleNav = () => {
    if (window.matchMedia('(max-width: 900px)').matches) setNavOpen((o) => !o);
    else setNavCollapsed((c) => !c);
  };
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash());
      setJump((j) => ({ at: targetFromHash(), n: j.n + 1 }));
      setNavOpen(false);
      document.querySelector('main')?.scrollTo?.(0, 0);
      window.scrollTo(0, 0);
    };
    // Clicking a link to the hash already showing fires no hashchange: jump again anyway.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#/"]');
      if (a && a.getAttribute('href') === location.hash) setJump((j) => ({ at: targetFromHash(), n: j.n + 1 }));
    };
    window.addEventListener('hashchange', onHash);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onClick);
    };
  }, []);

  const asOf = parseAsOf(state.settings.asOf);
  const trusted = state.settings.trusted;

  const reports = useMemo(() => {
    const out: Record<string, SectionReport> = {};
    for (const s of sections) out[s.id] = evaluateSection(s, state.answers, { asOf, trusted });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.answers, state.settings.asOf, trusted]);

  // Cross-section views. Cheap enough to recompute on each change.
  const tools = useMemo(() => {
    const people = collectPeople(sections, state.answers, asOf);
    return {
      people,
      hints: runChecks(sections, state.answers, asOf, people),
      notes: collectNotes(sections, state.answers, asOf),
      documents: documentsToGather(state.answers, sections, asOf),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.answers, state.settings.asOf]);
  const gathered = state.settings.gathered ?? [];
  const toolCounts = {
    notes: tools.notes.length,
    contacts: tools.people.length,
    hints: tools.hints.length,
    documents: tools.documents.filter((d) => !gathered.includes(d.id)).length,
  };

  const progress = overallProgress(Object.values(reports));
  const jumpNext = () => {
    const idx = sections.findIndex((s) => s.id === route);
    const order = idx < 0 ? sections : [...sections.slice(idx + 1), ...sections.slice(0, idx + 1)];
    const next = order.find((s) => !s.draft && reports[s.id].status !== 'done');
    location.hash = next ? `#/section/${next.id}` : '#/review';
  };

  const def = sectionById(route);

  return (
    <div class="app">
      <button
        type="button"
        class="skip"
        onClick={() => (document.getElementById('main') as HTMLElement | null)?.focus()}
      >
        Skip to questions
      </button>
      <TopBar
        state={state}
        progress={progress}
        onJumpNext={jumpNext}
        onToggleNav={toggleNav}
        navExpanded={navOpen || !navCollapsed}
      />
      <div class={`body ${navCollapsed ? 'nav-collapsed' : ''}`}>
        <SideNav current={route} reports={reports} counts={toolCounts} open={navOpen} onNavigate={() => setNavOpen(false)} onClose={() => setNavOpen(false)} />
        {navOpen && <div class="nav-scrim" onClick={() => setNavOpen(false)} />}
        <main id="main" tabIndex={-1}>
          <div class="local-banner no-print" role="note">
            Your answers are stored only in this browser. SF-86 responses can be very sensitive: use your own device, and clear your data when you
            are done. <a href="#/about">How privacy works</a>
          </div>
          <BackupReminder state={state} />
          {route === 'home' ? (
            <HomePage reports={reports} progress={progress} onContinue={jumpNext} />
          ) : route === 'review' ? (
            <ReviewPage reports={reports} all={state.answers} trusted={trusted} asOf={asOf} hints={tools.hints} />
          ) : route === 'about' ? (
            <AboutPage />
          ) : route === 'notes' ? (
            <NotesPage items={tools.notes} />
          ) : route === 'contacts' ? (
            <ContactsPage people={tools.people} hints={tools.hints} contacted={state.settings.contacted} />
          ) : route === 'documents' ? (
            <DocumentsPage items={tools.documents} gathered={gathered} />
          ) : def ? (
            <SectionPage
              key={def.id}
              def={def}
              report={reports[def.id]}
              reports={reports}
              all={state.answers}
              asOf={asOf}
              trusted={trusted}
              jump={jump}
              hints={tools.hints.filter((h) => h.sections.includes(def.id))}
              onNavigate={() => undefined}
            />
          ) : null}
          <p class="disclaimer no-print">
            Not affiliated with OPM or DCSA. Not legal advice. Based on the SF-86 Revised November 2016 (OMB No. 3206-0005).
          </p>
          <p class="credit no-print">
            Made by Benny Szeghy ·{' '}
            <a href="https://bennyszeghy.com" target="_blank" rel="noopener noreferrer">bennyszeghy.com</a> ·{' '}
            <a href="https://github.com/benjaminszeghy" target="_blank" rel="noopener noreferrer">GitHub</a> ·{' '}
            <a href="https://github.com/benjaminszeghy/sf86-assistant" target="_blank" rel="noopener noreferrer">Source code</a>
          </p>
        </main>
      </div>
      {!state.settings.noticeSeen && <PrivacyNotice />}
    </div>
  );
}
