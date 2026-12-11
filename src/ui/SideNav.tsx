import type { SectionReport, SectionStatus } from '../engine/completion';
import { GROUPS, sections } from '../sections';

const STATUS_TEXT: Record<SectionStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  done: 'Done',
  attention: 'Needs attention',
  draft: 'Coming soon',
};

export function StatusBadge({ report }: { report: SectionReport }) {
  const { status } = report;
  const detail = status === 'in-progress' && report.required ? `${report.answered}/${report.required}` : '';
  return (
    <span class={`badge badge-${status}`} title={STATUS_TEXT[status]}>
      <span class="badge-dot" aria-hidden="true" />
      <span class="sr-only">{STATUS_TEXT[status]}</span>
      {detail && <span class="badge-detail">{detail}</span>}
    </span>
  );
}

export function SideNav({
  current,
  reports,
  open,
  onNavigate,
  onClose,
}: {
  current: string;
  reports: Record<string, SectionReport>;
  open: boolean;
  onNavigate: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <nav id="sidenav" class={`sidenav ${open ? 'is-open' : ''}`} aria-label="Form sections">
      <div class="nav-drawer-head">
        <a href="#/" class="nav-home" onClick={() => onNavigate('home')}>
          Home
        </a>
        <button type="button" class="btn btn-icon" aria-label="Close sections" onClick={onClose}>
          ✕
        </button>
      </div>
      {GROUPS.map((group) => (
        <div class="nav-group">
          <h2 class="nav-group-title">{group}</h2>
          <ul>
            {sections
              .filter((s) => s.group === group)
              .map((s) => (
                <li>
                  <a
                    href={`#/section/${s.id}`}
                    class={`nav-tab ${current === s.id ? 'is-current' : ''} ${s.draft ? 'is-draft' : ''}`}
                    aria-current={current === s.id ? 'page' : undefined}
                    onClick={() => onNavigate(s.id)}
                  >
                    <span class="nav-num">{s.id}</span>
                    <span class="nav-title">{s.title}</span>
                    <StatusBadge report={reports[s.id]} />
                  </a>
                </li>
              ))}
          </ul>
        </div>
      ))}
      <div class="nav-group">
        <ul>
          <li>
            <a href="#/review" class={`nav-tab ${current === 'review' ? 'is-current' : ''}`} onClick={() => onNavigate('review')}>
              <span class="nav-num">✓</span>
              <span class="nav-title">Review and print</span>
            </a>
          </li>
          <li>
            <a href="#/about" class={`nav-tab ${current === 'about' ? 'is-current' : ''}`} onClick={() => onNavigate('about')}>
              <span class="nav-num">?</span>
              <span class="nav-title">About and privacy</span>
            </a>
          </li>
        </ul>
      </div>
    </nav>
  );
}
