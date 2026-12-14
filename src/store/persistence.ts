import type { Field, Scope, SectionDef } from '../schema/types';
import { isSensitive } from '../engine/completion';
import { sections as allSections } from '../sections';
import { conformAnswers, migrate, SCHEMA_VERSION } from './compat';

export { migrate, SCHEMA_VERSION };

/**
 * Never change this key: it is where every existing user's answers live. The
 * stored JSON carries its own schemaVersion, and migrations handle the rest.
 */
export const STORAGE_KEY = 'sf86-assistant:v1';
/** Prefix for safety copies of stored data this version could not use as is. */
export const BACKUP_PREFIX = 'sf86-assistant:backup:';
export const FORM_REVISION = 'SF-86 Revised November 2016 (OMB 3206-0005)';

export interface Settings {
  /** "Trust this browser": sensitive numbers can be entered and are saved. */
  trusted: boolean;
  /** Optional planned submission date "YYYY-MM-DD"; lookbacks count back from it. */
  asOf?: string;
  /** The privacy notice was acknowledged. */
  noticeSeen?: boolean;
  /** When the first answer was entered (ISO time); starts the backup reminder clock. */
  startedAt?: string;
  /** When answers last changed (ISO time). Settings changes do not count. */
  changedAt?: string;
  /** When answers were last downloaded or uploaded as a file (ISO time). */
  lastBackupAt?: string;
  /** The backup reminder is hidden until this ISO time. */
  backupSnoozeUntil?: string;
  /** Documents-to-gather items ticked as "I have this", by item id. */
  gathered?: string[];
  /** Contacts page: people you have given a heads-up, by their name key ("jane|doe"). */
  contacted?: string[];
  /**
   * Settings written by a newer version are kept as they are: every reader
   * spreads the stored object, so unknown keys survive a round trip.
   */
  [key: string]: unknown;
}

export interface AppState {
  answers: Record<string, Scope>;
  settings: Settings;
  savedAt?: string;
}

export interface ExportFile {
  app: 'sf86-assistant';
  schemaVersion: number;
  formRevision: string;
  savedAt: string;
  includesSensitive: boolean;
  answers: Record<string, Scope>;
  settings?: Pick<Settings, 'asOf' | 'gathered' | 'contacted'>;
}

export const emptyState = (): AppState => ({ answers: {}, settings: { trusted: false } });

/** Deep copy of answers with every sensitive field removed, at any depth. */
export function stripSensitive(answers: Record<string, Scope>, sections: SectionDef[]): Record<string, Scope> {
  const out: Record<string, Scope> = {};
  for (const [id, scope] of Object.entries(answers)) {
    const def = sections.find((s) => s.id === id);
    out[id] = def ? stripScope(scope, def.fields) : structuredClone(scope);
  }
  return out;
}

function stripScope(scope: Scope, fields: Field[]): Scope {
  const copy: Scope = { ...scope };
  for (const f of fields) {
    if (f.kind === 'group') {
      Object.assign(copy, stripScope(copy, f.fields));
    } else if (f.kind === 'list') {
      const entries = copy[f.id];
      if (Array.isArray(entries)) copy[f.id] = entries.map((e) => stripScope(e as Scope, f.fields));
    } else if (isSensitive(f)) {
      delete copy[f.id];
      delete copy[`${f.id}:legacy`];
    }
  }
  return copy;
}

export function loadState(
  storage: Storage | undefined = globalThis.localStorage,
  sections: SectionDef[] = allSections,
): AppState {
  let raw: string | null | undefined;
  try {
    raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<AppState> & { schemaVersion?: number };
    const version = typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : SCHEMA_VERSION;
    // Written by a newer version (e.g. a stale tab after an update): keep a
    // copy before this older code's autosave replaces it.
    if (version > SCHEMA_VERSION) backup(storage, raw);
    const answers = parsed.answers && typeof parsed.answers === 'object' && !Array.isArray(parsed.answers) ? parsed.answers : {};
    return {
      answers: conformAnswers(migrate(answers, version), sections),
      settings: { trusted: false, ...parsed.settings },
      savedAt: parsed.savedAt,
    };
  } catch {
    // Unreadable or a migration failed: never let the next autosave destroy it.
    if (raw) backup(storage, raw);
    return emptyState();
  }
}

function backup(storage: Storage | undefined, raw: string) {
  try {
    storage?.setItem(BACKUP_PREFIX + new Date().toISOString(), raw);
  } catch {
    // Storage full: nothing more we can do without a network.
  }
}

export function saveState(
  state: AppState,
  sections: SectionDef[],
  storage: Storage | undefined = globalThis.localStorage,
): string {
  const savedAt = new Date().toISOString();
  const answers = state.settings.trusted ? state.answers : stripSensitive(state.answers, sections);
  storage?.setItem(
    STORAGE_KEY,
    JSON.stringify({ schemaVersion: SCHEMA_VERSION, savedAt, settings: state.settings, answers }),
  );
  return savedAt;
}

export function clearState(storage: Storage | undefined = globalThis.localStorage) {
  storage?.removeItem(STORAGE_KEY);
}

export function buildExport(state: AppState, sections: SectionDef[], includeSensitive: boolean): ExportFile {
  return {
    app: 'sf86-assistant',
    schemaVersion: SCHEMA_VERSION,
    formRevision: FORM_REVISION,
    savedAt: new Date().toISOString(),
    includesSensitive: includeSensitive,
    answers: includeSensitive ? structuredClone(state.answers) : stripSensitive(state.answers, sections),
    settings: exportSettings(state.settings),
  };
}

/** Checklist settings (lists of ids) that travel with a downloaded file. */
const LIST_SETTINGS = ['gathered', 'contacted'] as const;

/** Settings that travel with a downloaded file: the planned submission date and the checklists. */
function exportSettings(s: Settings): ExportFile['settings'] {
  const out: ExportFile['settings'] = {};
  if (s.asOf) out.asOf = s.asOf;
  for (const k of LIST_SETTINGS) if (s[k]?.length) out[k] = [...s[k]!];
  return Object.keys(out).length ? out : undefined;
}

export class ImportError extends Error {}

/** Validate and migrate an uploaded JSON file. Throws ImportError with a readable message. */
export function parseImport(text: string, sections: SectionDef[] = allSections): ExportFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError('That file is not valid JSON.');
  }
  if (!data || typeof data !== 'object') throw new ImportError('That file is empty or not an SF86 Assistant file.');
  const file = data as Partial<ExportFile>;
  if (file.app !== 'sf86-assistant') throw new ImportError('That file was not made by SF86 Assistant.');
  if (typeof file.schemaVersion !== 'number' || file.schemaVersion > SCHEMA_VERSION) {
    throw new ImportError('That file comes from a newer version of SF86 Assistant. Reload the page and try again.');
  }
  if (!file.answers || typeof file.answers !== 'object' || Array.isArray(file.answers)) {
    throw new ImportError('That file has no answers in it.');
  }
  return {
    app: 'sf86-assistant',
    schemaVersion: SCHEMA_VERSION,
    formRevision: file.formRevision ?? FORM_REVISION,
    savedAt: file.savedAt ?? '',
    includesSensitive: !!file.includesSensitive,
    answers: conformAnswers(migrate(file.answers as Record<string, Scope>, file.schemaVersion), sections),
    settings:
      file.settings && typeof file.settings === 'object'
        ? {
            asOf: typeof file.settings.asOf === 'string' ? file.settings.asOf : undefined,
            ...Object.fromEntries(
              LIST_SETTINGS.map((k) => {
                const v = (file.settings as Record<string, unknown>)[k];
                return [k, Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined];
              }),
            ),
          }
        : undefined,
  };
}
