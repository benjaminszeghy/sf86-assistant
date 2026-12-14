import { useEffect, useState } from 'preact/hooks';
import type { SectionReport } from '../engine/completion';
import type { CoverageResult } from '../engine/coverage';
import { monthToValue } from '../engine/dates';
import type { Ctx, DateRangeValue, ListField, Scope, SectionDef } from '../schema/types';
import { sections } from '../sections';
import { newId, setValue } from '../store/store';
import { FieldList, resolveTarget } from './Fields';
import { HelpBody } from './HelpTip';
import { openEntries } from './openEntries';
import { StatusBadge } from './SideNav';
import { Timeline } from './Timeline';
import { HistoryOverview } from './HistoryOverview';
import { BACKGROUND } from '../help/background';
import { IssueLinks } from './IssueLinks';
import { HintList } from './Hints';
import type { Hint } from '../engine/checks';
import { NoteBox, NoteButton, useNote } from './Notes';
import { SCOPE_NOTE } from '../store/notes';

interface Props {
  def: SectionDef;
  report: SectionReport;
  reports: Record<string, SectionReport>;
  all: Record<string, Scope>;
  asOf: Date;
  trusted: boolean;
  /** Field to scroll to, as an index path inside the section ("residences.2.address"). */
  jump?: { at?: string; n: number };
  /** Cross-section hints that involve this section. */
  hints?: Hint[];
  onNavigate: (id: string) => void;
}

export function SectionPage({ def, report, reports, all, asOf, trusted, jump, hints = [], onNavigate }: Props) {
  const [showOverview, setShowOverview] = useState(false);
  const isHistory = ['11', '12', '13A'].includes(def.id);
  const [showMissing, setShowMissing] = useState(false);
  const [helpOpen, setHelpOpen] = useState(() => !window.matchMedia?.('(max-width: 600px)').matches);
  const section = all[def.id] ?? {};
  const ctx: Ctx = { scope: section, section, all, asOf };
  const index = sections.findIndex((s) => s.id === def.id);
  const prev = sections[index - 1];
  const next = sections[index + 1];

  const [, rerender] = useState(0);
  const sectionNote = useNote(section, SCOPE_NOTE);

  const focusEntry = (entryId: string) => {
    openEntries.add(entryId);
    rerender((n) => n + 1);
    requestAnimationFrame(() => document.getElementById(`entry-${entryId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // Jump to a field: expand the entries around it, scroll it into view, focus it and flash it.
  useEffect(() => {
    if (!jump?.at) return;
    const { elementId, open } = resolveTarget(def.id, def.fields, section, jump.at);
    for (const id of open) openEntries.add(id);
    rerender((n) => n + 1);
    const timer = setTimeout(() => {
      const el = elementId ? document.getElementById(elementId) : null;
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('is-target');
      const input = el.querySelector<HTMLElement>('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button.entry-toggle');
      input?.focus({ preventScroll: true });
      setTimeout(() => el.classList.remove('is-target'), 2500);
    }, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def.id, jump?.at, jump?.n]);

  const addForGap = (result: CoverageResult, start: number, end: number) => {
    const { list: listId, range: rangeId } = result.rule;
    const entries = (section[listId] as Scope[] | undefined) ?? [];
    // Prefill only the edges we actually know. A gap that starts at the window start
    // does not tell us when this entry really began, and the form wants real dates,
    // so leave "From" blank there. A gap that runs to the reference month is "Present".
    const listDef = def.fields.find((f) => f.id === listId) as ListField | undefined;
    const rangeDef = listDef?.fields.find((f) => f.id === rangeId) as { allowPresent?: boolean } | undefined;
    const range: DateRangeValue = {};
    if (start > result.windowStart) range.from = monthToValue(start);
    if (end >= result.windowEnd && rangeDef?.allowPresent !== false) range.present = true;
    else range.to = monthToValue(end);
    const entry: Scope = { _id: newId(), [rangeId]: range };
    openEntries.add(String(entry._id));
    setValue([def.id, listId], [...entries, entry]);
    requestAnimationFrame(() => document.getElementById(`entry-${entry._id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <article class="section-page" aria-labelledby="section-title">
      <header class="section-head">
        <div class="section-kicker">
          Section {def.id}
          {def.lookback && <span class="lookback">Lookback: {def.lookback}</span>}
          <StatusBadge report={report} />
        </div>
        <h1 id="section-title">
          {def.title} <NoteButton note={sectionNote.note} label={`Section ${def.id}`} onClick={sectionNote.toggle} />
        </h1>
        <NoteBox scopePath={[def.id]} noteKey={SCOPE_NOTE} raw={sectionNote.raw} editing={sectionNote.editing} setEditing={sectionNote.setEditing} />
      </header>

      {(def.help || BACKGROUND[def.id]) && (
        <aside class={`section-help ${helpOpen ? '' : 'is-closed'}`}>
          <button type="button" class="section-help-toggle" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
            {helpOpen ? 'Hide instructions' : 'Show instructions'}
          </button>
          {helpOpen && (
            <div class="section-help-body">
              {def.help && <HelpBody help={def.help} />}
              {BACKGROUND[def.id] && <BackgroundBody id={def.id} />}
            </div>
          )}
        </aside>
      )}

      {def.draft ? (
        <div class="draft-note">
          <p>
            <strong>This section is still being built.</strong> Its questions will appear here soon. Until then, have a look at the
            official form for what Section {def.id} asks.
          </p>
        </div>
      ) : (
        <>
          {report.coverage.map((result) => {
            const list = def.fields.find((f) => f.id === result.rule.list) as ListField | undefined;
            const entries = (section[result.rule.list] as Scope[] | undefined) ?? [];
            return (
              <Timeline
                result={result}
                labelFor={(i) => (list?.summary ? list.summary(entries[i], i) : `${list?.itemLabel ?? 'Entry'} ${i + 1}`)}
                onGap={(a, b) => addForGap(result, a, b)}
                onSegment={focusEntry}
              />
            );
          })}
          {isHistory && (
            <div class="history-toggle">
              <button type="button" class="btn btn-small" aria-expanded={showOverview} onClick={() => setShowOverview(!showOverview)}>
                {showOverview ? 'Hide' : 'Compare with'} residences, schools and jobs
              </button>
              {showOverview && <HistoryOverview reports={reports} current={def.id} />}
            </div>
          )}
          <FieldList fields={def.fields} env={{ ctx, path: [def.id], trusted, showMissing }} />

          {report.issues.length > 0 && (
            <div class="issues">
              <button type="button" class="btn btn-quiet" aria-expanded={showMissing} onClick={() => setShowMissing(!showMissing)}>
                {showMissing ? 'Hide' : 'Show'} what's left in this section ({report.issues.length})
              </button>
              {showMissing && <IssueLinks sectionId={def.id} issues={report.issues} />}
            </div>
          )}
          {report.status === 'done' && <p class="done-note">This section is complete.</p>}
          <HintList hints={hints} />
        </>
      )}

      <footer class="section-foot">
        {prev ? (
          <a class="btn" href={`#/section/${prev.id}`} onClick={() => onNavigate(prev.id)}>
            ← {prev.id}. {prev.title}
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a class="btn btn-primary" href={`#/section/${next.id}`} onClick={() => onNavigate(next.id)}>
            {next.id}. {next.title} →
          </a>
        ) : (
          <a class="btn btn-primary" href="#/review" onClick={() => onNavigate('review')}>
            Review and print →
          </a>
        )}
      </footer>
    </article>
  );
}

function BackgroundBody({ id }: { id: string }) {
  const bg = BACKGROUND[id];
  return (
    <div class="background">
      <span class="help-kicker">Background: why this is asked</span>
      <p class="help-para">{bg.why}</p>
      {bg.guidelines && (
        <p class="bg-guidelines">
          Adjudicative guideline{bg.guidelines.length > 1 ? 's' : ''}: {bg.guidelines.join('; ')}
        </p>
      )}
      {bg.tips && (
        <>
          <span class="help-kicker">Tips</span>
          <ul class="bg-tips">
            {bg.tips.map((t) => (
              <li>{t}</li>
            ))}
          </ul>
        </>
      )}
      {bg.sources && (
        <p class="bg-sources">
          Sources:{' '}
          {bg.sources.map((s, i) => (
            <>
              {i > 0 && ' · '}
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.title}
              </a>
            </>
          ))}
        </p>
      )}
    </div>
  );
}
