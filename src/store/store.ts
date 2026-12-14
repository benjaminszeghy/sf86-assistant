import { useEffect, useState } from 'preact/hooks';
import type { Scope } from '../schema/types';
import { sections } from '../sections';
import { loadState, saveState, clearState, emptyState, stripSensitive, type AppState, type Settings } from './persistence';

type Listener = (s: AppState) => void;

let state: AppState = loadState();
const listeners = new Set<Listener>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function emit() {
  for (const l of listeners) l(state);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const savedAt = saveState(state, sections);
      state = { ...state, savedAt };
      emit();
    } catch {
      // Storage full or blocked (private mode): the page still works in memory.
    }
  }, 400);
}

export function getState(): AppState {
  return state;
}

/** Path segments: ["11", "residences", "<entryId>", "address"]. Entry ids select list items. */
export type Path = string[];

/** Immutable set of a value at a path. List items are addressed by their `_id`. */
function setIn(obj: unknown, path: Path, value: unknown): unknown {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  if (Array.isArray(obj)) {
    return obj.map((item) =>
      (item as Scope)._id === head ? setIn(item, rest, value) : item,
    );
  }
  const base = (obj && typeof obj === 'object' ? obj : {}) as Scope;
  const next = { ...base };
  if (rest.length === 0 && value === undefined) delete next[head];
  else next[head] = setIn(base[head], rest, value);
  return next;
}

export function setValue(path: Path, value: unknown) {
  // Answer changes (not settings changes) drive the backup reminder.
  const now = new Date().toISOString();
  const settings = { ...state.settings, startedAt: state.settings.startedAt ?? now, changedAt: now };
  state = { ...state, settings, answers: setIn(state.answers, path, value) as Record<string, Scope> };
  emit();
  scheduleSave();
}

export function replaceAnswers(answers: Record<string, Scope>, asOf?: string) {
  // An uploaded file may hold SSNs or document numbers. Keep them only if this browser is trusted.
  if (!state.settings.trusted) answers = stripSensitive(answers, sections);
  state = { ...state, answers, settings: { ...state.settings, asOf: asOf ?? state.settings.asOf, changedAt: new Date().toISOString() } };
  emit();
  scheduleSave();
}

export function updateSettings(patch: Partial<Settings>) {
  // Turning "Trust this browser" off forgets sensitive numbers right away: in memory, on screen and in storage.
  const answers = patch.trusted === false && state.settings.trusted ? stripSensitive(state.answers, sections) : state.answers;
  state = { ...state, answers, settings: { ...state.settings, ...patch } };
  emit();
  scheduleSave();
}

export function clearAll() {
  clearTimeout(saveTimer);
  clearState();
  state = { ...emptyState(), settings: { trusted: false, noticeSeen: true } };
  emit();
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function useAppState(): AppState {
  const [s, set] = useState(state);
  useEffect(() => {
    listeners.add(set);
    set(state);
    return () => {
      listeners.delete(set);
    };
  }, []);
  return s;
}
