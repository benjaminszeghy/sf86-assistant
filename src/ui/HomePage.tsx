import type { OverallProgress, SectionReport } from '../engine/completion';
import { GROUPS, sections } from '../sections';
import { StatusBadge } from './SideNav';

/** Landing page: what the tool is, overall progress, and every section by group. */
export function HomePage({
  reports,
  progress,
  onContinue,
}: {
  reports: Record<string, SectionReport>;
  progress: OverallProgress;
  onContinue: () => void;
}) {
  const started = Object.values(reports).some((r) => r.status !== 'not-started' && r.status !== 'draft');
  return (
    <article class="section-page home">
      <h1>Prepare your SF-86, section by section</h1>
      <p class="home-lead">
        SF86 Assistant walks through every section of the Questionnaire for National Security Positions, explains what each one asks and why,
        and checks that your residence, school and job history covers the years the form requires. Everything stays in this browser.
      </p>
      <div class="home-progress">
        <div>
          <strong>{progress.percent}%</strong> overall · {progress.sectionsDone} of {progress.sectionsTotal} sections done
        </div>
        <span class="progress-track" aria-hidden="true">
          <span class="progress-fill" style={{ width: `${progress.percent}%` }} />
        </span>
        <button type="button" class="btn btn-primary" onClick={onContinue}>
          {started ? 'Continue where you left off →' : 'Start with Section 1 →'}
        </button>
      </div>
      <div class="home-tips">
        <div>
          <h2>Before you start</h2>
          <ul>
            <li>Gather addresses, dates and contacts for the last 10 years of homes, schools and jobs.</li>
            <li>Have your passport, birth or naturalization documents, and a recent credit report nearby.</li>
            <li>Not sure of a date? Enter your best estimate and tick "Est.". A gap is worse than an estimate.</li>
            <li>
              Not sure about an answer yet? Use the ✎ button beside any question to mark it for later or jot a note. They are all collected under{' '}
              <a href="#/notes">Notes and flags</a>.
            </li>
            <li>
              See <a href="#/documents">Documents to gather</a> for what to have at hand, and <a href="#/contacts">Contacts</a> for everyone you have
              listed.
            </li>
          </ul>
        </div>
        <div>
          <h2>Your data</h2>
          <ul>
            <li>Answers autosave in this browser only. Nothing is sent anywhere.</li>
            <li>Use Download / Upload to keep a JSON copy or move to another device.</li>
            <li>
              Read <a href="#/about">how privacy works</a>, and clear your data on shared computers.
            </li>
          </ul>
        </div>
      </div>
      <div class="home-groups">
        {GROUPS.map((g) => (
          <section class="home-group">
            <h2>{g}</h2>
            <ul>
              {sections
                .filter((s) => s.group === g)
                .map((s) => (
                  <li>
                    <a href={`#/section/${s.id}`}>
                      <span class="nav-num">{s.id}</span>
                      <span class="home-title">{s.title}</span>
                      <StatusBadge report={reports[s.id]} />
                    </a>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}
