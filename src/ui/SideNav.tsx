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

export interface ToolCounts {
  notes: number;
  contacts: number;
  hints: number;
  documents: number;
}

function ToolTab({ id, icon, title, count, countTitle, current, onNavigate }: { id: string; icon: string; title: string; count?: number; countTitle?: string; current: string; onNavigate: (id: string) => void }) {
  return (
    <li>
      <a href={`#/${id}`} class={`nav-tab ${current === id ? 'is-current' : ''}`} aria-current={current === id ? 'page' : undefined} onClick={() => onNavigate(id)}>
        <span class="nav-num" aria-hidden="true">{icon}</span>
        <span class="nav-title">{title}</span>
        {!!count && (
          <span class="nav-count" title={countTitle}>
            {count}
            {countTitle && <span class="sr-only"> {countTitle}</span>}
          </span>
        )}
      </a>
    </li>
  );
}

export function SideNav({
  current,
  reports,
  counts,
  open,
  onNavigate,
  onClose,
}: {
  current: string;
  reports: Record<string, SectionReport>;
  counts?: ToolCounts;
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
        <h2 class="nav-group-title">Tools</h2>
        <ul>
          <ToolTab id="review" icon="✓" title="Review and print" count={counts?.hints} countTitle="things worth a second look" current={current} onNavigate={onNavigate} />
          <ToolTab id="notes" icon="✎" title="Notes and flags" count={counts?.notes} current={current} onNavigate={onNavigate} />
          <ToolTab id="contacts" icon="@" title="Contacts" count={counts?.contacts} current={current} onNavigate={onNavigate} />
          <ToolTab id="documents" icon="▤" title="Documents to gather" count={counts?.documents} countTitle="not ticked off yet" current={current} onNavigate={onNavigate} />
          <ToolTab id="about" icon="?" title="About and privacy" current={current} onNavigate={onNavigate} />
        </ul>
      </div>
    </nav>
  );
}
