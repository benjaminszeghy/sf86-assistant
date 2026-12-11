import { useEffect, useMemo, useState } from 'preact/hooks';
import { evaluateSection, overallProgress, type SectionReport } from '../engine/completion';
import { sectionById, sections } from '../sections';
import { useAppState } from '../store/store';
import { AboutPage, PrivacyNotice, ReviewPage } from './Pages';
import { SectionPage } from './SectionPage';
import { SideNav } from './SideNav';
import { TopBar } from './TopBar';

function routeFromHash(): string {
  const h = location.hash;
  const m = /^#\/section\/([\w]+)/.exec(h);
  if (m && sectionById(m[1])) return m[1];
  if (h === '#/review') return 'review';
  if (h === '#/about') return 'about';
  return sections[0].id;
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
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash());
      setNavOpen(false);
      document.querySelector('main')?.scrollTo?.(0, 0);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const asOf = parseAsOf(state.settings.asOf);
  const trusted = state.settings.trusted;

  const reports = useMemo(() => {
    const out: Record<string, SectionReport> = {};
    for (const s of sections) out[s.id] = evaluateSection(s, state.answers, { asOf, trusted });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.answers, state.settings.asOf, trusted]);

  const progress = overallProgress(Object.values(reports));
  const jumpNext = () => {
    const start = Math.max(0, sections.findIndex((s) => s.id === route));
    const order = [...sections.slice(start + 1), ...sections.slice(0, start + 1)];
    const next = order.find((s) => !s.draft && reports[s.id].status !== 'done');
    location.hash = next ? `#/section/${next.id}` : '#/review';
  };

  const def = sectionById(route);

  return (
    <div class="app">
      <a class="skip" href="#main">
        Skip to questions
      </a>
      <TopBar state={state} progress={progress} onJumpNext={jumpNext} onToggleNav={() => setNavOpen(!navOpen)} />
      <div class="body">
        <SideNav current={route} reports={reports} open={navOpen} onNavigate={() => setNavOpen(false)} />
        {navOpen && <div class="nav-scrim" onClick={() => setNavOpen(false)} />}
        <main id="main" tabIndex={-1}>
          <div class="local-banner no-print" role="note">
            Your answers are stored only in this browser. SF-86 responses can be very sensitive: use your own device, and clear your data when you
            are done. <a href="#/about">How privacy works</a>
          </div>
          {route === 'review' ? (
            <ReviewPage reports={reports} all={state.answers} trusted={trusted} asOf={asOf} />
          ) : route === 'about' ? (
            <AboutPage />
          ) : def ? (
            <SectionPage
              key={def.id}
              def={def}
              report={reports[def.id]}
              reports={reports}
              all={state.answers}
              asOf={asOf}
              trusted={trusted}
              onNavigate={() => undefined}
            />
          ) : null}
          <p class="disclaimer no-print">
            Not affiliated with OPM or DCSA. Not legal advice. Based on the SF-86 Revised November 2016 (OMB No. 3206-0005).
          </p>
        </main>
      </div>
      {!state.settings.noticeSeen && <PrivacyNotice />}
    </div>
  );
}
