import { useEffect, useState } from 'preact/hooks';
import { sections } from '../sections';
import { buildExport, type AppState } from '../store/persistence';
import { updateSettings } from '../store/store';

const DAY = 24 * 60 * 60 * 1000;
/** Remind once answers have gone this long without a downloaded copy. */
export const BACKUP_AFTER_DAYS = 2;

/** Download the answers as JSON and remember when, for the backup reminder. */
export function downloadAnswers(state: AppState, includeSensitive: boolean) {
  const data = buildExport(state, sections, includeSensitive);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sf86-answers-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  updateSettings({ lastBackupAt: new Date().toISOString(), backupSnoozeUntil: undefined });
}

/**
 * Whether to show the backup reminder: there are answers, they changed after
 * the last download, and that download (or the first answer) is more than
 * BACKUP_AFTER_DAYS old. Snoozing hides it for a day.
 */
export function backupDue(state: AppState, now = Date.now()): boolean {
  const { lastBackupAt, startedAt, backupSnoozeUntil } = state.settings;
  if (!Object.keys(state.answers).length || !state.savedAt) return false;
  if (backupSnoozeUntil && Date.parse(backupSnoozeUntil) > now) return false;
  // Data saved before changedAt existed: the last save is the best guess.
  const changedAt = state.settings.changedAt ?? state.savedAt;
  if (lastBackupAt && Date.parse(changedAt) <= Date.parse(lastBackupAt)) return false;
  const since = Date.parse(lastBackupAt ?? startedAt ?? state.savedAt);
  return Number.isFinite(since) && now - since > BACKUP_AFTER_DAYS * DAY;
}

export function ago(iso?: string): string {
  if (!iso) return 'never';
  const days = Math.floor((Date.now() - Date.parse(iso)) / DAY);
  if (!Number.isFinite(days)) return 'never';
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

/** navigator.storage.persisted(): true, false, or undefined where the browser has no such API. */
export function usePersisted(): [boolean | undefined, () => Promise<void>] {
  const [persisted, setPersisted] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted, () => undefined);
  }, []);
  const ask = async () => {
    try {
      setPersisted(await navigator.storage.persist());
    } catch {
      setPersisted(false);
    }
  };
  return [persisted, ask];
}

export function BackupReminder({ state }: { state: AppState }) {
  const [persisted, ask] = usePersisted();
  if (!backupDue(state)) return null;
  const snooze = () => updateSettings({ backupSnoozeUntil: new Date(Date.now() + DAY).toISOString() });
  return (
    <div class="backup-banner no-print" role="status">
      <p>
        <strong>Keep a copy of your answers.</strong> Last download: {ago(state.settings.lastBackupAt)}, with changes since.{' '}
        <span class="hide-sm">
          Browsers can clear a site's saved data on their own (Safari does after 7 days without a visit, and clearing browsing history does too).
        </span>
      </p>
      <div class="backup-actions">
        <button type="button" class="btn btn-primary btn-small" onClick={() => downloadAnswers(state, false)}>
          Download a copy
        </button>
        {persisted === false && (
          <button type="button" class="btn btn-small" onClick={ask} title="Asks the browser not to clear this site's saved answers on its own">
            Ask the browser to keep my answers
          </button>
        )}
        <button type="button" class="btn btn-small btn-quiet" onClick={snooze}>
          Remind me tomorrow
        </button>
      </div>
    </div>
  );
}

/** Settings menu block: last backup and whether the browser promised to keep the data. */
export function StorageStatus({ state }: { state: AppState }) {
  const [persisted, ask] = usePersisted();
  return (
    <div class="menu-field">
      <span>Backups</span>
      <small>Last downloaded copy: {ago(state.settings.lastBackupAt)}.</small>
      {persisted === true && <small>This browser has agreed to keep your answers until you clear them.</small>}
      {persisted === false && (
        <>
          <small>This browser may clear your answers on its own if storage runs low or the site goes unused.</small>
          <button type="button" class="btn btn-small" onClick={ask}>
            Ask the browser to keep my answers
          </button>
        </>
      )}
    </div>
  );
}
