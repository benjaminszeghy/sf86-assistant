import { useEffect, useState } from 'preact/hooks';
import type { SectionReport } from '../engine/completion';
import { formatStored } from '../engine/dates';
import type { AddressValue, DateRangeValue, DateValue, Field, NameValue, PhoneValue, Scope } from '../schema/types';
import { sections } from '../sections';
import { updateSettings } from '../store/store';
import { isSensitive, isVisible } from '../engine/completion';
import { StatusBadge } from './SideNav';
import { HistoryOverview } from './HistoryOverview';
import { IssueLinks } from './IssueLinks';
import { HintList } from './Hints';
import { walkAnswers } from '../engine/walk';
import type { Hint } from '../engine/checks';

/** Shown on first visit and on the About page. */
export function PrivacyText() {
  return (
    <>
      <p>
        <strong>Everything you type stays in this browser.</strong> SF86 Assistant has no server, no accounts, no cookies and no analytics. Your
        answers are saved in this browser's local storage on this device, and in any JSON file you choose to download. The page's security policy
        blocks it from sending data anywhere, and you can <a href="#/about?at=verify">check that yourself</a>.
      </p>
      <p>
        <strong>SF-86 answers are sensitive.</strong> They can include your history, finances, health, relatives and foreign contacts. Anyone who
        uses this browser profile, or who gets a copy of your JSON file, can read them. Do not use a shared or public computer, keep downloaded
        files somewhere safe, and use <em>Settings → Clear my data</em> when you are done. Browser extensions you have installed can read any page
        you open, this one included.
      </p>
      <p>
        <strong>Trust this browser</strong> (top bar) is off by default. While it is off, Social Security and passport/document number boxes
        are grayed out and nothing is stored for them. Turn it on only on your own device.
      </p>
    </>
  );
}

export function PrivacyNotice() {
  return (
    <div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
        <h2 id="privacy-title">Before you start</h2>
        <PrivacyText />
        <p class="muted">
          SF86 Assistant helps you gather and check your answers. It is not affiliated with OPM or DCSA, it does not submit anything, and it is
          not legal advice. Always follow the official form and your security office's instructions.
        </p>
        <button type="button" class="btn btn-primary" onClick={() => updateSettings({ noticeSeen: true })}>
          I understand
        </button>
      </div>
    </div>
  );
}

export function AboutPage() {
  // "#/about?at=verify" scrolls to the self-check steps.
  useEffect(() => {
    if (!/[?&]at=verify\b/.test(location.hash)) return;
    const t = setTimeout(() => document.getElementById('verify')?.scrollIntoView({ block: 'start' }), 50);
    return () => clearTimeout(t);
  }, [location.hash]);
  return (
    <article class="section-page prose">
      <h1>About SF86 Assistant</h1>
      <PrivacyText />
      <h2>What it is</h2>
      <p>
        A free, open-source helper for preparing the Questionnaire for National Security Positions (Standard Form 86, Revised November 2016, OMB
        No. 3206-0005). It follows the form section by section, quotes the form's own instructions, checks that your residence, school and
        employment history covers the required years without gaps, and lets you download your answers to keep beside e-App while you type them in.
      </p>
      <h2>How answers are judged</h2>
      <p>
        Clearance decisions follow the National Security Adjudicative Guidelines (SEAD 4, effective June 8, 2017) and the
        "whole-person concept": adjudicators weigh how serious, how recent and how frequent something was, the circumstances, your age at the
        time, whether it was voluntary, rehabilitation and lasting change, the potential for pressure or coercion, and the likelihood it happens
        again. Each section's instructions include a short background on which guideline it relates to, with sources.
      </p>
      <p>
        Sources:{' '}
        <a href="https://sgp.fas.org/othergov/intel/sead-4.pdf" target="_blank" rel="noopener noreferrer">SEAD 4</a> ·{' '}
        <a href="https://www.dcsa.mil/Portals/91/Documents/pv/DODCAF/DOD_CAF_Whole_Person_Factsheet_042021.pdf" target="_blank" rel="noopener noreferrer">
          DCSA whole-person fact sheet
        </a>
      </p>
      <h2>What it is not</h2>
      <p>
        It is not affiliated with OPM, DCSA or any agency. It does not submit anything. It is not legal advice. Your investigator or security
        officer has the final word.
      </p>
      <p>
        Source code: <a href="https://github.com/benjaminszeghy/sf86-assistant">github.com/benjaminszeghy/sf86-assistant</a> (MIT license).
      </p>
      <h2>Who made it</h2>
      <p>
        Benny Szeghy built SF86 Assistant. More of Benny's work:{' '}
        <a href="https://bennyszeghy.com" target="_blank" rel="noopener noreferrer">bennyszeghy.com</a> ·{' '}
        <a href="https://github.com/benjaminszeghy" target="_blank" rel="noopener noreferrer">GitHub</a>
      </p>
      <h2 id="verify">Check the privacy claims yourself</h2>
      <ul>
        <li>
          <strong>Go offline.</strong> Once this page has loaded, turn off Wi-Fi. Everything keeps working, because nothing is sent or fetched.
        </li>
        <li>
          <strong>Watch the network.</strong> Open your browser's developer tools (F12), choose the Network tab, and fill in a few sections. After
          the page and its two files load, no requests appear.
        </li>
        <li>
          <strong>Read the security policy.</strong> View the page source: its Content-Security-Policy says <code>connect-src 'none'</code> and{' '}
          <code>default-src 'none'</code>, so the browser itself refuses any attempt to send data.
        </li>
        <li>
          <strong>See what is stored.</strong> In developer tools, under Application → Local storage, there is one entry,{' '}
          <code>sf86-assistant:v1</code>. <em>Clear my data</em> deletes it.
        </li>
        <li>
          <strong>Match the code.</strong> The site is built from the public source by GitHub Actions. <code>SHA256SUMS.txt</code> next to this page
          lists the hash of every file served, and the build is reproducible, so a developer can build the same commit and get the same hashes. The
          steps are in <code>docs/PRIVACY.md</code> in the repository.
        </li>
      </ul>
      <p class="muted">
        The site is hosted on GitHub Pages. Like any web host, GitHub can see that your IP address loaded the page, but never what you type.
      </p>
    </article>
  );
}

/* ---------- review and print ---------- */

function show(field: Field, scope: Scope, trusted: boolean): string {
  if ('naLabel' in field && field.naLabel && scope[`${field.id}:na`]) return field.naLabel;
  if (isSensitive(field) && !trusted) return '(enter in e-App)';
  const v = scope[field.id];
  if (v === undefined || v === '') return '';
  switch (field.kind) {
    case 'ssn':
      return String(v).replace(/^(\d{3})(\d{2})(\d{4})$/, '$1-$2-$3');
    case 'yesno':
      return v === 'yes' ? 'Yes' : v === 'no' ? 'No' : "I don't know";
    case 'radio':
    case 'select':
      return field.options?.find((o) => o.value === v)?.label ?? String(v);
    case 'checkboxes':
      return (v as string[]).map((x) => field.options.find((o) => o.value === x)?.label ?? x).join(', ');
    case 'date': {
      const d = v as DateValue;
      return `${formatStored(d.value)}${d.est ? ' (Est.)' : ''}`;
    }
    case 'daterange': {
      const r = v as DateRangeValue;
      return `${formatStored(r.from)}${r.fromEst ? ' (Est.)' : ''} to ${r.present ? 'Present' : formatStored(r.to) + (r.toEst ? ' (Est.)' : '')}`;
    }
    case 'name': {
      const n = v as NameValue;
      return [n.last && `${n.last},`, n.first, n.nmn ? 'NMN' : n.middle, n.suffix, n.initialsOnly ? '(initials only)' : '']
        .filter(Boolean)
        .join(' ');
    }
    case 'address': {
      const a = v as AddressValue;
      if (field.apoOnly) return [a.street, a.apoType, a.apoState, a.zip].filter(Boolean).join(' ');
      return [a.street, a.city, a.county && `${a.county} County`, a.state, a.zip, a.country ?? 'United States'].filter(Boolean).join(', ');
    }
    case 'phone': {
      const p = v as PhoneValue;
      return [p.number, p.ext && `ext. ${p.ext}`, p.international && '(international/DSN)', p.time].filter(Boolean).join(' ');
    }
    default:
      return String(v);
  }
}

/** The pieces e-App asks for in separate boxes, each copyable on its own. */
function copyParts(field: Field, scope: Scope, trusted: boolean): { label: string; value: string }[] {
  if ('naLabel' in field && field.naLabel && scope[`${field.id}:na`]) return [];
  if (isSensitive(field) && !trusted) return [];
  const v = scope[field.id];
  if (v === undefined || v === '' || v === null) return [];
  const parts = (pairs: [string, unknown][]) =>
    pairs.filter(([, x]) => typeof x === 'string' && x.trim() !== '').map(([label, x]) => ({ label, value: String(x) }));
  switch (field.kind) {
    case 'name': {
      const n = v as NameValue;
      return parts([['Last', n.last], ['First', n.first], ['Middle', n.nmn ? '' : n.middle], ['Suffix', n.suffix]]);
    }
    case 'address': {
      const a = v as AddressValue;
      if (field.apoOnly) return parts([['Address', a.street], ['APO/FPO', a.apoType], ['State code', a.apoState], ['ZIP', a.zip]]);
      return parts([['Street', a.street], ['City', a.city], ['County', a.county], ['State', a.state], ['ZIP', a.zip], ['Country', a.country]]);
    }
    case 'phone': {
      const p = v as PhoneValue;
      return parts([['Number', p.number], ['Ext.', p.ext]]);
    }
    case 'daterange': {
      const r = v as DateRangeValue;
      return parts([['From', formatStored(r.from)], ['To', r.present ? '' : formatStored(r.to)]]);
    }
    case 'date':
      return parts([['Date', formatStored((v as DateValue).value)]]);
    default: {
      const text = show(field, scope, trusted);
      return text ? [{ label: 'Copy', value: text }] : [];
    }
  }
}

function CopyChip({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1200);
    } catch {
      // Clipboard blocked (old browser or permissions): the text is still selectable.
    }
  };
  return (
    <button type="button" class={`copy-chip ${done ? 'is-done' : ''}`} onClick={copy} title={`Copy ${value}`}>
      {done ? 'Copied' : label === 'Copy' ? 'Copy' : `${label}: ${value}`}
    </button>
  );
}

function ReviewFields({ fields, scope, section, all, trusted, asOf, copyMode }: { fields: Field[]; scope: Scope; section: Scope; all: Record<string, Scope>; trusted: boolean; asOf: Date; copyMode?: boolean }) {
  const ctx = { scope, section, all, asOf };
  return (
    <dl class="review-dl">
      {fields.map((f) => {
        if (f.kind === 'info' || !isVisible(f, ctx)) return null;
        if (f.kind === 'group')
          return (
            <div class="review-group">
              <dt>{f.label}</dt>
              <dd>
                <ReviewFields fields={f.fields} scope={scope} section={section} all={all} trusted={trusted} asOf={asOf} copyMode={copyMode} />
              </dd>
            </div>
          );
        if (f.kind === 'list') {
          const entries = (scope[f.id] as Scope[] | undefined) ?? [];
          return (
            <div class="review-list">
              <dt>
                {f.label} ({entries.length})
              </dt>
              <dd>
                {entries.map((e, i) => (
                  <div class="review-entry">
                    <h4>
                      {f.itemLabel} #{i + 1}
                    </h4>
                    <ReviewFields fields={f.fields} scope={e} section={section} all={all} trusted={trusted} asOf={asOf} copyMode={copyMode} />
                  </div>
                ))}
              </dd>
            </div>
          );
        }
        const est = (f.kind === 'money' || f.kind === 'number') && scope[`${f.id}:est`] ? ' (Est.)' : '';
        const text = show(f, scope, trusted) + (show(f, scope, trusted) ? est : '');
        return (
          <div class="review-row">
            <dt>{f.label}</dt>
            <dd class={text ? '' : 'blank'}>
              {text || 'Not answered'}
              {copyMode && text && (
                <span class="copy-parts no-print">
                  {copyParts(f, scope, trusted).map((p) => (
                    <CopyChip label={p.label} value={p.value} />
                  ))}
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function ReviewPage({
  reports,
  all,
  trusted,
  asOf,
  hints,
}: {
  reports: Record<string, SectionReport>;
  all: Record<string, Scope>;
  trusted: boolean;
  asOf: Date;
  hints: Hint[];
}) {
  const open = sections.filter((s) => !s.draft && reports[s.id].issues.length);
  const [copyMode, setCopyMode] = useState(false);
  let copyable = 0;
  if (copyMode) {
    walkAnswers(sections, all, asOf, (v) => {
      if (v.field.kind !== 'list' && v.field.kind !== 'group' && copyParts(v.field, v.scope, trusted).length) copyable++;
    });
  }
  return (
    <article class="section-page review">
      <header class="section-head no-print">
        <h1>Review and print</h1>
        <p>Everything you have entered, in form order. Print it or save it as a PDF to keep beside e-App while you type.</p>
        <div class="review-actions">
          <button type="button" class="btn btn-primary" onClick={() => window.print()}>
            Print or save as PDF
          </button>
          <label class="check">
            <input type="checkbox" checked={copyMode} onChange={(e) => setCopyMode((e.target as HTMLInputElement).checked)} />
            <span>Show copy buttons (for typing into e-App)</span>
          </label>
        </div>
        {copyMode && (
          <p class="copy-note" role="status">
            {copyable > 0
              ? `Copy buttons are now under each of your ${copyable} answers in the sections below. Click one to copy it, then paste into e-App.`
              : 'No answers to copy yet. Copy buttons appear under each answer once you fill in sections.'}
          </p>
        )}
      </header>
      <HintList hints={hints} />
      {open.length > 0 && (
        <section class="review-open no-print">
          <h2>Still to do</h2>
          <ul>
            {open.map((s) => (
              <li>
                <a href={`#/section/${s.id}`}>
                  Section {s.id}. {s.title}
                </a>
                : {reports[s.id].issues.length} item{reports[s.id].issues.length === 1 ? '' : 's'}
                <IssueLinks sectionId={s.id} issues={reports[s.id].issues} limit={5} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <HistoryOverview reports={reports} />
      <h1 class="print-only">SF86 Assistant: my answers</h1>
      <p class="print-only muted">Printed {new Date().toLocaleDateString()}. Working notes, not an official form.</p>
      {sections
        .filter((s) => !s.draft)
        .map((s) => (
          <section class="review-section">
            <h2>
              Section {s.id}. {s.title} <StatusBadge report={reports[s.id]} />
            </h2>
            <ReviewFields fields={s.fields} scope={all[s.id] ?? {}} section={all[s.id] ?? {}} all={all} trusted={trusted} asOf={asOf} copyMode={copyMode} />
          </section>
        ))}
    </article>
  );
}
