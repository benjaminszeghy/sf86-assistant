import { useRef, useState } from 'preact/hooks';
import type { OverallProgress } from '../engine/completion';
import { sections } from '../sections';
import { ImportError, parseImport, stripSensitive, type AppState } from '../store/persistence';
import { downloadAnswers, StorageStatus } from './Backup';
import { clearAll, replaceAnswers, updateSettings } from '../store/store';

interface Props {
  state: AppState;
  progress: OverallProgress;
  onJumpNext: () => void;
  onToggleNav: () => void;
  navExpanded: boolean;
}

export function TopBar({ state, progress, onJumpNext, onToggleNav, navExpanded }: Props) {
  const [menu, setMenu] = useState<null | 'export' | 'settings'>(null);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { trusted } = state.settings;

  const download = (includeSensitive: boolean) => {
    downloadAnswers(state, includeSensitive);
    setMenu(null);
  };

  const upload = async (file: File) => {
    try {
      const parsed = parseImport(await file.text());
      const count = Object.keys(parsed.answers).length;
      const ok = window.confirm(
        `Replace your current answers with the ${count} section${count === 1 ? '' : 's'} in "${file.name}"?` +
          (parsed.savedAt ? `\nSaved ${new Date(parsed.savedAt).toLocaleString()}.` : ''),
      );
      if (ok) {
        replaceAnswers(parsed.answers, parsed.settings?.asOf);
        // The answers now match a file the user has, so that file is a backup.
        const { gathered, contacted } = parsed.settings ?? {};
        updateSettings({ lastBackupAt: new Date().toISOString(), ...(gathered ? { gathered } : {}), ...(contacted ? { contacted } : {}) });
        setMessage(`Loaded ${file.name}.`);
      }
    } catch (e) {
      setMessage(e instanceof ImportError ? e.message : 'Could not read that file.');
    }
  };

  return (
    <header class="topbar">
      <button
        type="button"
        class="btn btn-icon nav-toggle"
        aria-label={navExpanded ? 'Hide sections' : 'Show sections'}
        aria-expanded={navExpanded}
        aria-controls="sidenav"
        onClick={onToggleNav}
      >
        ☰
      </button>
      <a class="brand" href="#/" title="Home">
        <span class="brand-mark" aria-hidden="true">86</span>
        <span class="brand-name">SF86 Assistant</span>
      </a>

      <button type="button" class="progress" onClick={onJumpNext} title="Go to the next unfinished section">
        <span class="progress-text">
          {progress.percent}% · {progress.sectionsDone} of {progress.sectionsTotal} sections done
        </span>
        <span class="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} aria-label="Overall progress">
          <span class="progress-fill" style={{ width: `${progress.percent}%` }} />
        </span>
      </button>

      <div class="top-actions">
        <label class={`trust ${trusted ? 'is-on' : ''}`} title="Allow SSNs and passport/document numbers to be entered and saved in this browser">
          <input
            type="checkbox"
            checked={trusted}
            onChange={(e) => {
              const box = e.target as HTMLInputElement;
              const hasSensitive = JSON.stringify(stripSensitive(state.answers, sections)) !== JSON.stringify(state.answers);
              if (!box.checked && hasSensitive && !window.confirm('Turning this off deletes the Social Security and passport/document numbers saved in this browser. Continue?')) {
                box.checked = true;
                return;
              }
              updateSettings({ trusted: box.checked });
            }}
          />
          <span class="trust-switch" aria-hidden="true" />
          <span>
            Trust <span class="hide-sm">this </span>browser
          </span>
        </label>
        <span class="saved" aria-live="polite">
          {state.savedAt ? `Saved on this device ${new Date(state.savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'Not saved yet'}
        </span>
        <div class="menu-wrap">
          <button type="button" class="btn" aria-expanded={menu === 'export'} onClick={() => setMenu(menu === 'export' ? null : 'export')}>
            <span class="hide-sm">Download / Upload</span>
            <span class="show-sm">Save file</span>
          </button>
          {menu === 'export' && (
            <div class="menu" role="menu">
              <p class="menu-note">A JSON file of your answers. Keep it somewhere safe: it holds sensitive personal information.</p>
              <button type="button" class="btn btn-block" onClick={() => download(false)}>
                Download JSON (without SSN and document numbers)
              </button>
              {trusted && (
                <button type="button" class="btn btn-block" onClick={() => download(true)}>
                  Download JSON including sensitive numbers
                </button>
              )}
              <button type="button" class="btn btn-block" onClick={() => fileRef.current?.click()}>
                Upload a saved JSON file…
              </button>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) upload(f);
              (e.target as HTMLInputElement).value = '';
              setMenu(null);
            }}
          />
        </div>
        <div class="menu-wrap">
          <button type="button" class="btn btn-quiet" aria-expanded={menu === 'settings'} onClick={() => setMenu(menu === 'settings' ? null : 'settings')}>
            <span class="hide-sm">Settings</span>
            <span class="show-sm" aria-label="Settings">⚙</span>
          </button>
          {menu === 'settings' && (
            <div class="menu menu-right" role="menu">
              <label class="menu-field">
                <span>Count lookbacks back from</span>
                <input
                  class="input"
                  type="date"
                  value={state.settings.asOf ?? ''}
                  onInput={(e) => updateSettings({ asOf: (e.target as HTMLInputElement).value || undefined })}
                />
                <small>Leave blank to use today. Set it to the day you expect to submit.</small>
              </label>
              <StorageStatus state={state} />
              <button
                type="button"
                class="btn btn-block btn-danger"
                onClick={() => {
                  if (window.confirm('Delete all answers saved in this browser? Download a JSON copy first if you want to keep them.')) {
                    clearAll();
                    setMenu(null);
                    setMessage('All saved answers were deleted from this browser.');
                  }
                }}
              >
                Clear my data
              </button>
            </div>
          )}
        </div>
      </div>
      {message && (
        <div class="toast" role="status">
          {message}
          <button type="button" class="btn btn-small btn-quiet" onClick={() => setMessage(null)}>
            OK
          </button>
        </div>
      )}
    </header>
  );
}
