import type { Field, Scope, SectionDef } from '../schema/types';
import { isSensitive } from '../engine/completion';

export const STORAGE_KEY = 'sf86-assistant:v1';
export const SCHEMA_VERSION = 1;
export const FORM_REVISION = 'SF-86 Revised November 2016 (OMB 3206-0005)';

export interface Settings {
  /** "Trust this browser": sensitive numbers can be entered and are saved. */
  trusted: boolean;
  /** Optional planned submission date "YYYY-MM-DD"; lookbacks count back from it. */
  asOf?: string;
  /** The privacy notice was acknowledged. */
  noticeSeen?: boolean;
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
  settings?: Pick<Settings, 'asOf'>;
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
    }
  }
  return copy;
}

export function loadState(storage: Storage | undefined = globalThis.localStorage): AppState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<AppState> & { schemaVersion?: number };
    return {
      answers: migrate(parsed.answers ?? {}, parsed.schemaVersion ?? SCHEMA_VERSION),
      settings: { trusted: false, ...parsed.settings },
      savedAt: parsed.savedAt,
    };
  } catch {
    return emptyState();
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
    settings: state.settings.asOf ? { asOf: state.settings.asOf } : undefined,
  };
}

export class ImportError extends Error {}

/** Validate and migrate an uploaded JSON file. Throws ImportError with a readable message. */
export function parseImport(text: string): ExportFile {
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
    answers: migrate(file.answers as Record<string, Scope>, file.schemaVersion),
    settings: file.settings,
  };
}

/** Upgrade answers saved by older schema versions. Add steps here as the schema evolves. */
export function migrate(answers: Record<string, Scope>, _from: number): Record<string, Scope> {
  return answers;
}
