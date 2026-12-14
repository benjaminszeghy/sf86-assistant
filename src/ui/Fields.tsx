import { useState } from 'preact/hooks';
import type {
  AddressValue,
  Ctx,
  DateRangeValue,
  DateValue,
  Field,
  ListField,
  NameValue,
  PhoneValue,
  Scope,
} from '../schema/types';
import { evaluateEntry, isAnswered, isSensitive, isVisible } from '../engine/completion';
import { newId, setValue, type Path } from '../store/store';
import { HelpTip, HelpBody } from './HelpTip';
import {
  ApoStateSelect,
  Check,
  CountrySelect,
  DayInput,
  MonthInput,
  Select,
  StateSelect,
  TextArea,
  TextInput,
} from './inputs';
import { openEntries } from './openEntries';
import { NoteBox, NoteButton, useNote } from './Notes';
import { noteKey, readNote, SCOPE_NOTE } from '../store/notes';

export interface RenderEnv {
  ctx: Ctx;
  /** Path to the current scope, e.g. ["11"] or ["11", "residences", "<entryId>"]. */
  path: Path;
  trusted: boolean;
  /** Show "Not answered yet" hints (after the user visits the review page or asks for them). */
  showMissing: boolean;
}

export const domId = (path: Path, id: string) => ['f', ...path, id].join('-').replace(/[^\w-]/g, '_');

export function FieldList({ fields, env }: { fields: Field[]; env: RenderEnv }) {
  return (
    <div class="fields">
      {fields.map((f) => (isVisible(f, env.ctx) ? <FieldView key={f.id} field={f} env={env} /> : null))}
    </div>
  );
}

function FieldView({ field, env }: { field: Field; env: RenderEnv }) {
  const { ctx, path } = env;
  const scope = ctx.scope;
  const set = (v: unknown) => setValue([...path, field.id], v);
  const id = domId(path, field.id);
  const nk = noteKey(field.id);
  const note = useNote(scope, nk);
  const noteButton = <NoteButton note={note.note} label={field.label} onClick={note.toggle} />;
  const noteBox = <NoteBox scopePath={path} noteKey={nk} raw={note.raw} editing={note.editing} setEditing={note.setEditing} />;

  if (field.kind === 'info') {
    return (
      <div class={`info info-${field.tone ?? 'note'}`}>
        <strong>{field.label}</strong>
        {field.help && <HelpBody help={field.help} />}
      </div>
    );
  }

  if (field.kind === 'group') {
    const anyMissing =
      !!field.requireAny &&
      env.showMissing &&
      !field.fields.some((f) => f.kind !== 'info' && f.kind !== 'group' && f.kind !== 'list' && isVisible(f, ctx) && isAnswered(f, scope));
    // Inside a requireAny group the children are individually optional.
    const childFields = field.requireAny
      ? field.fields.map((f) => (f.kind === 'info' || f.kind === 'group' || f.kind === 'list' ? f : { ...f, required: false, hideOptional: true }))
      : field.fields;
    return (
      <fieldset class={`group ${anyMissing ? 'is-missing' : ''}`} id={`${id}-wrap`}>
        <legend>
          {field.label} <HelpTip help={field.help} label={field.label} />
          {noteButton}
        </legend>
        {noteBox}
        {field.help?.note && <p class="group-note">{field.help.note}</p>}
        {field.requireAny && <p class={`group-note ${anyMissing ? 'missing-note' : ''}`}>{field.requireAny}</p>}
        <FieldList fields={childFields as Field[]} env={env} />
      </fieldset>
    );
  }

  if (field.kind === 'list') return <ListView field={field} env={env} />;

  const locked = isSensitive(field) && !env.trusted;
  const na = 'naLabel' in field && field.naLabel ? !!scope[`${field.id}:na`] : false;
  const disabled = locked || na;
  const required = field.required !== false;
  const missing = env.showMissing && required && !locked && !isAnswered(field, scope);

  let control: preact.JSX.Element;
  switch (field.kind) {
    case 'text':
    case 'email':
    case 'number':
    case 'money':
      control = (
        <TextInput
          id={id}
          value={scope[field.id] as string}
          onChange={set}
          type={field.kind === 'email' ? 'email' : 'text'}
          inputMode={field.kind === 'number' || field.kind === 'money' ? 'decimal' : undefined}
          placeholder={field.kind === 'money' ? 'U.S. dollars' : field.placeholder}
          disabled={disabled}
        />
      );
      if (field.allowEst && (field.kind === 'money' || field.kind === 'number')) {
        control = (
          <div class="date-row">
            {control}
            <Check
              label="Est."
              checked={!!scope[`${field.id}:est`]}
              disabled={disabled}
              onChange={(on) => setValue([...path, `${field.id}:est`], on || undefined)}
            />
          </div>
        );
      }
      break;
    case 'textarea':
      control = <TextArea id={id} value={scope[field.id] as string} onChange={set} disabled={disabled} />;
      break;
    case 'ssn':
      control = <SsnInput id={id} value={scope[field.id] as string} onChange={set} disabled={disabled} locked={locked} />;
      break;
    case 'yesno':
    case 'radio': {
      const options =
        field.kind === 'yesno'
          ? [
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              ...(field.allowUnknown ? [{ value: 'unknown', label: "I don't know" }] : []),
            ]
          : field.options ?? [];
      control = (
        <div class={`radios ${field.kind === 'yesno' ? 'radios-inline' : ''}`} role="radiogroup" aria-labelledby={`${id}-label`}>
          {options.map((o) => (
            <label class={`radio ${scope[field.id] === o.value ? 'is-on' : ''}`}>
              <input
                type="radio"
                name={id}
                value={o.value}
                checked={scope[field.id] === o.value}
                disabled={disabled}
                onChange={() => set(o.value)}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      );
      break;
    }
    case 'select':
      control = <Select id={id} value={scope[field.id] as string} onChange={set} options={field.options ?? []} disabled={disabled} />;
      break;
    case 'checkboxes': {
      const checked = (scope[field.id] as string[] | undefined) ?? [];
      control = (
        <div class="checks">
          {field.options.map((o) => (
            <Check
              label={o.label}
              checked={checked.includes(o.value)}
              disabled={disabled}
              onChange={(on) => {
                const next = on ? [...checked, o.value] : checked.filter((c) => c !== o.value);
                set(next.length ? next : undefined);
              }}
            />
          ))}
        </div>
      );
      break;
    }
    case 'country':
      control = <CountrySelect id={id} value={scope[field.id] as string} onChange={set} disabled={disabled} />;
      break;
    case 'state':
      control = <StateSelect id={id} value={scope[field.id] as string} onChange={set} disabled={disabled} />;
      break;
    case 'date': {
      const v = (scope[field.id] ?? {}) as DateValue;
      const put = (patch: Partial<DateValue>) => {
        const next = { ...v, ...patch };
        set(next.value || next.est ? next : undefined);
      };
      control = (
        <div class="date-row">
          {field.precision === 'month' ? (
            <MonthInput id={id} label={field.label} value={v.value} onChange={(x) => put({ value: x })} disabled={disabled} />
          ) : (
            <DayInput id={id} label={field.label} value={v.value} onChange={(x) => put({ value: x })} disabled={disabled} />
          )}
          {field.allowEst !== false && <Check label="Est." checked={!!v.est} onChange={(x) => put({ est: x || undefined })} disabled={disabled} />}
        </div>
      );
      break;
    }
    case 'daterange':
      control = <DateRangeInput id={id} field={field} value={scope[field.id] as DateRangeValue} onChange={set} disabled={disabled} />;
      break;
    case 'name':
      control = <NameInput id={id} noSuffix={field.noSuffix} value={scope[field.id] as NameValue} onChange={set} disabled={disabled} />;
      break;
    case 'address':
      control = <AddressInput id={id} field={field} value={scope[field.id] as AddressValue} onChange={set} disabled={disabled} />;
      break;
    case 'phone':
      control = <PhoneInput id={id} timeOfDay={field.timeOfDay} value={scope[field.id] as PhoneValue} onChange={set} disabled={disabled} />;
      break;
  }

  const composite = ['daterange', 'name', 'address', 'phone', 'yesno', 'radio', 'checkboxes', 'date'].includes(field.kind);
  return (
    <div class={`field w-${field.width ?? (composite ? 'full' : 'half')} ${missing ? 'is-missing' : ''} ${locked ? 'is-locked' : ''}`} id={`${id}-wrap`}>
      <div class="field-label" id={`${id}-label`}>
        {composite ? <span>{field.label}</span> : <label for={id}>{field.label}</label>}
        {!required && !(field as { hideOptional?: boolean }).hideOptional && <span class="optional">optional</span>}
        <HelpTip help={field.help} label={field.label} />
        {noteButton}
      </div>
      {control}
      {'naLabel' in field && field.naLabel && (
        <Check
          label={field.naLabel}
          checked={na}
          disabled={locked}
          onChange={(on) => setValue([...path, `${field.id}:na`], on || undefined)}
        />
      )}
      {locked && (
        <p class="lock-note">
          Turn on <strong>Trust this browser</strong> at the top to enter and save this number. Otherwise enter it directly in e-App.
        </p>
      )}
      {missing && <p class="missing-note">Not answered yet.</p>}
      {noteBox}
    </div>
  );
}

/* ---------- composite inputs ---------- */

function SsnInput(props: { id: string; value?: string; onChange: (v?: string) => void; disabled: boolean; locked: boolean }) {
  const [show, setShow] = useState(false);
  const digits = (props.value ?? '').replace(/\D/g, '');
  const pretty = digits.length > 5 ? `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}` : digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
  return (
    <div class="ssn-row">
      <input
        id={props.id}
        class="input ssn"
        type={(show ? 'text' : 'password') as 'text'}
        inputMode="numeric"
        autoComplete="off"
        maxLength={11}
        placeholder={props.locked ? 'Locked' : '###-##-####'}
        disabled={props.disabled}
        value={props.locked ? '' : pretty}
        onInput={(e) => {
          const d = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 9);
          props.onChange(d || undefined);
        }}
      />
      {!props.locked && (
        <button type="button" class="btn btn-small btn-quiet" onClick={() => setShow(!show)}>
          {show ? 'Hide' : 'Show'}
        </button>
      )}
    </div>
  );
}

function DateRangeInput(props: {
  id: string;
  field: { precision: 'month' | 'day'; allowPresent?: boolean; label: string };
  value?: DateRangeValue;
  onChange: (v?: DateRangeValue) => void;
  disabled: boolean;
}) {
  const v = props.value ?? {};
  const put = (patch: Partial<DateRangeValue>) => {
    const next: DateRangeValue = { ...v, ...patch };
    for (const k of Object.keys(next) as (keyof DateRangeValue)[]) if (next[k] === undefined || next[k] === false) delete next[k];
    props.onChange(Object.keys(next).length ? next : undefined);
  };
  const Input = props.field.precision === 'month' ? MonthInput : DayInput;
  return (
    <div class="range">
      <div class="range-end">
        <span class="sub-label">From</span>
        <Input id={`${props.id}-from`} label="From date" value={v.from} onChange={(x) => put({ from: x })} disabled={props.disabled} />
        <Check label="Est." checked={!!v.fromEst} onChange={(x) => put({ fromEst: x })} disabled={props.disabled} />
      </div>
      <div class="range-end">
        <span class="sub-label">To</span>
        <Input id={`${props.id}-to`} label="To date" value={v.present ? undefined : v.to} onChange={(x) => put({ to: x })} disabled={props.disabled || !!v.present} />
        <Check label="Est." checked={!!v.toEst} onChange={(x) => put({ toEst: x })} disabled={props.disabled || !!v.present} />
        {props.field.allowPresent !== false && (
          <Check label="Present" checked={!!v.present} onChange={(x) => put({ present: x, to: x ? undefined : v.to })} disabled={props.disabled} />
        )}
      </div>
    </div>
  );
}

function NameInput(props: { id: string; value?: NameValue; onChange: (v?: NameValue) => void; disabled: boolean; noSuffix?: boolean }) {
  const v = props.value ?? {};
  const put = (patch: Partial<NameValue>) => {
    const next: NameValue = { ...v, ...patch };
    for (const k of Object.keys(next) as (keyof NameValue)[]) if (!next[k]) delete next[k];
    props.onChange(Object.keys(next).length ? next : undefined);
  };
  return (
    <div class="name-grid">
      <label class="sub">
        <span class="sub-label">Last name</span>
        <TextInput id={`${props.id}-last`} value={v.last} onChange={(x) => put({ last: x })} disabled={props.disabled} autoComplete="off" />
      </label>
      <label class="sub">
        <span class="sub-label">First name</span>
        <TextInput id={`${props.id}-first`} value={v.first} onChange={(x) => put({ first: x })} disabled={props.disabled} />
      </label>
      <label class="sub">
        <span class="sub-label">Middle name</span>
        <TextInput id={`${props.id}-middle`} value={v.nmn ? '' : v.middle} onChange={(x) => put({ middle: x })} disabled={props.disabled || !!v.nmn} />
      </label>
      {!props.noSuffix && (
        <label class="sub sub-narrow">
          <span class="sub-label">Suffix</span>
          <Select
            id={`${props.id}-suffix`}
            value={v.suffix}
            onChange={(x) => put({ suffix: x })}
            disabled={props.disabled}
            placeholder="None"
            options={['Jr', 'Sr', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'Other'].map((s) => ({ value: s, label: s }))}
          />
        </label>
      )}
      <div class="name-flags">
        <Check label="No middle name (NMN)" checked={!!v.nmn} onChange={(x) => put({ nmn: x, middle: x ? undefined : v.middle })} disabled={props.disabled} />
        <Check label="Initials only" checked={!!v.initialsOnly} onChange={(x) => put({ initialsOnly: x })} disabled={props.disabled} />
      </div>
    </div>
  );
}

function AddressInput(props: {
  id: string;
  field: { street?: boolean; zip?: boolean; county?: boolean; apoOnly?: boolean };
  value?: AddressValue;
  onChange: (v?: AddressValue) => void;
  disabled: boolean;
}) {
  const v = props.value ?? {};
  const put = (patch: Partial<AddressValue>) => {
    const next: AddressValue = { ...v, ...patch };
    for (const k of Object.keys(next) as (keyof AddressValue)[]) if (!next[k]) delete next[k];
    props.onChange(Object.keys(next).length ? next : undefined);
  };
  const d = props.disabled;

  if (props.field.apoOnly) {
    return (
      <div class="addr-grid">
        <label class="sub sub-wide">
          <span class="sub-label">Address (unit, PSC, box)</span>
          <TextInput id={`${props.id}-street`} value={v.street} onChange={(x) => put({ street: x })} disabled={d} />
        </label>
        <label class="sub sub-narrow">
          <span class="sub-label">APO/FPO</span>
          <Select
            id={`${props.id}-apotype`}
            value={v.apoType}
            onChange={(x) => put({ apoType: x as AddressValue['apoType'] })}
            disabled={d}
            options={['APO', 'FPO', 'DPO'].map((s) => ({ value: s, label: s }))}
          />
        </label>
        <label class="sub">
          <span class="sub-label">State code</span>
          <ApoStateSelect id={`${props.id}-apostate`} value={v.apoState} onChange={(x) => put({ apoState: x as AddressValue['apoState'] })} disabled={d} />
        </label>
        <label class="sub sub-narrow">
          <span class="sub-label">ZIP code</span>
          <TextInput id={`${props.id}-zip`} value={v.zip} onChange={(x) => put({ zip: x })} inputMode="numeric" disabled={d} />
        </label>
      </div>
    );
  }

  const isUS = !v.country || v.country === 'United States';
  return (
    <div class="addr-grid">
      {props.field.street !== false && (
        <label class="sub sub-wide">
          <span class="sub-label">Street</span>
          <TextInput id={`${props.id}-street`} value={v.street} onChange={(x) => put({ street: x })} disabled={d} />
        </label>
      )}
      <label class="sub">
        <span class="sub-label">City</span>
        <TextInput id={`${props.id}-city`} value={v.city} onChange={(x) => put({ city: x })} disabled={d} />
      </label>
      {props.field.county && (
        <label class="sub">
          <span class="sub-label">County</span>
          <TextInput id={`${props.id}-county`} value={v.county} onChange={(x) => put({ county: x })} disabled={d} />
        </label>
      )}
      {isUS && (
        <label class="sub">
          <span class="sub-label">State</span>
          <StateSelect id={`${props.id}-state`} value={v.state} onChange={(x) => put({ state: x })} disabled={d} />
        </label>
      )}
      {isUS && props.field.zip !== false && (
        <label class="sub sub-narrow">
          <span class="sub-label">ZIP code</span>
          <TextInput id={`${props.id}-zip`} value={v.zip} onChange={(x) => put({ zip: x })} inputMode="numeric" disabled={d} />
        </label>
      )}
      <label class="sub">
        <span class="sub-label">Country</span>
        <CountrySelect
          id={`${props.id}-country`}
          value={v.country ?? 'United States'}
          onChange={(x) =>
            put(x && x !== 'United States' ? { country: x, state: undefined, zip: undefined } : { country: undefined })
          }
          disabled={d}
        />
      </label>
    </div>
  );
}

function PhoneInput(props: { id: string; value?: PhoneValue; onChange: (v?: PhoneValue) => void; disabled: boolean; timeOfDay?: boolean }) {
  const v = props.value ?? {};
  const put = (patch: Partial<PhoneValue>) => {
    const next: PhoneValue = { ...v, ...patch };
    for (const k of Object.keys(next) as (keyof PhoneValue)[]) if (!next[k]) delete next[k];
    props.onChange(Object.keys(next).length ? next : undefined);
  };
  return (
    <div class="phone-row">
      <TextInput id={props.id} label="Telephone number" type="tel" value={v.number} onChange={(x) => put({ number: x })} disabled={props.disabled} placeholder="Area code and number" />
      <TextInput id={`${props.id}-ext`} label="Extension" value={v.ext} onChange={(x) => put({ ext: x })} disabled={props.disabled} placeholder="Ext." />
      <Check label="International or DSN" checked={!!v.international} onChange={(x) => put({ international: x })} disabled={props.disabled} />
      {props.timeOfDay && (
        <Select
          id={`${props.id}-time`}
          label="Time of day"
          value={v.time}
          onChange={(x) => put({ time: x as PhoneValue['time'] })}
          disabled={props.disabled}
          placeholder="Day / Night"
          options={[
            { value: 'day', label: 'Day' },
            { value: 'night', label: 'Night' },
            { value: 'both', label: 'Both' },
          ]}
        />
      )}
    </div>
  );
}

/* ---------- repeatable entries ---------- */

export function plural(field: ListField): string {
  if (field.itemLabelPlural) return field.itemLabelPlural;
  const w = field.itemLabel;
  if (/[^aeiou]y$/i.test(w)) return w.slice(0, -1) + 'ies';
  if (/(s|x|z|ch|sh)$/i.test(w)) return w + 'es';
  return w + 's';
}

function ListView({ field, env }: { field: ListField; env: RenderEnv }) {
  const entries = (env.ctx.scope[field.id] as Scope[] | undefined) ?? [];
  const listPath = [...env.path, field.id];
  const [, force] = useState(0);
  const [undo, setUndo] = useState<{ entry: Scope; index: number } | null>(null);
  const canAdd = field.max === undefined || entries.length < field.max;
  const listNote = useNote(env.ctx.scope, noteKey(field.id));
  const [editingEntryNote, setEditingEntryNote] = useState<string | null>(null);

  const setEntries = (next: Scope[]) => setValue(listPath, next.length ? next : undefined);
  const add = () => {
    const entry = { _id: newId() };
    openEntries.add(entry._id);
    setEntries([...entries, entry]);
  };
  const remove = (i: number) => {
    setUndo({ entry: entries[i], index: i });
    setEntries(entries.filter((_, j) => j !== i));
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= entries.length) return;
    const next = [...entries];
    [next[i], next[j]] = [next[j], next[i]];
    setEntries(next);
  };
  const toggle = (eid: string) => {
    if (openEntries.has(eid)) openEntries.delete(eid);
    else openEntries.add(eid);
    force((n) => n + 1);
  };

  return (
    <section class="list" aria-label={field.label} id={`${domId(env.path, field.id)}-wrap`}>
      <div class="list-head">
        <h3>
          {field.label} <span class="count">{entries.length}</span>
        </h3>
        <HelpTip help={field.help} label={field.label} />
        <NoteButton note={listNote.note} label={field.label} onClick={listNote.toggle} />
      </div>
      <NoteBox scopePath={env.path} noteKey={noteKey(field.id)} raw={listNote.raw} editing={listNote.editing} setEditing={listNote.setEditing} />
      {entries.length === 0 && <p class="empty">No {plural(field)} yet.</p>}
      <ol class="entries">
        {entries.map((entry, i) => {
          const eid = String(entry._id);
          const open = openEntries.has(eid);
          const entryEnv: RenderEnv = { ...env, ctx: { ...env.ctx, scope: entry }, path: [...listPath, eid] };
          const summary = field.summary?.(entry, i) || 'New entry, not filled in yet';
          const er = evaluateEntry(field.fields, entryEnv.ctx, env.trusted);
          const left = er.issues.length;
          const problem = er.issues.some((x) => x.message !== 'Not answered yet.' && !x.message.startsWith('Add '));
          return (
            <li class={`entry ${open ? 'is-open' : ''}`} id={`entry-${eid}`} key={eid}>
              <div class="entry-head">
                <button type="button" class="entry-toggle" aria-expanded={open} onClick={() => toggle(eid)}>
                  <span class="entry-num">#{i + 1}</span>
                  <span class="entry-summary">{summary}</span>
                  {left > 0 ? (
                    <span class={`entry-flag ${problem ? 'is-bad' : ''}`} title={er.issues.slice(0, 6).map((x) => `${x.label}: ${x.message}`).join('\n')}>
                      ⚠ {problem ? 'Check entry' : `${left} to fill`}
                    </span>
                  ) : (
                    <span class="entry-flag is-done">✓ Complete</span>
                  )}
                  <span class="chev" aria-hidden="true">{open ? '▾' : '▸'}</span>
                </button>
                <div class="entry-tools">
                  <NoteButton
                    note={readNote(entry[SCOPE_NOTE])}
                    label={`${field.itemLabel} ${i + 1}`}
                    onClick={() => {
                      openEntries.add(eid);
                      setEditingEntryNote(editingEntryNote === eid ? null : eid);
                    }}
                  />
                  <button type="button" class="btn btn-icon" aria-label={`Move ${field.itemLabel} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    class="btn btn-icon"
                    aria-label={`Move ${field.itemLabel} ${i + 1} down`}
                    disabled={i === entries.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button type="button" class="btn btn-icon btn-danger" aria-label={`Remove ${field.itemLabel} ${i + 1}`} onClick={() => remove(i)}>
                    ✕
                  </button>
                </div>
              </div>
              {open && (
                <div class="entry-body">
                  <NoteBox
                    scopePath={entryEnv.path}
                    noteKey={SCOPE_NOTE}
                    raw={entry[SCOPE_NOTE]}
                    editing={editingEntryNote === eid}
                    setEditing={(on) => setEditingEntryNote(on ? eid : null)}
                  />
                  <FieldList fields={field.fields} env={entryEnv} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {undo && (
        <div class="undo" role="status">
          Removed {field.itemLabel} #{undo.index + 1}.
          <button
            type="button"
            class="btn btn-small"
            onClick={() => {
              const next = [...entries];
              next.splice(Math.min(undo.index, next.length), 0, undo.entry);
              setEntries(next);
              setUndo(null);
            }}
          >
            Undo
          </button>
          <button type="button" class="btn btn-small btn-quiet" onClick={() => setUndo(null)}>
            Dismiss
          </button>
        </div>
      )}
      {canAdd && (
        <button type="button" class="btn btn-add" onClick={add}>
          + {field.addLabel ?? `Add another ${field.itemLabel}`}
        </button>
      )}
    </section>
  );
}

/* ---------- jumping to a field ---------- */

/** Finds a field by id in a scope's fields, looking inside groups (groups match too). */
function findInScope(fields: Field[], id: string): Field | undefined {
  for (const f of fields) {
    if (f.id === id) return f;
    if (f.kind === 'group') {
      const hit = findInScope(f.fields, id);
      if (hit) return hit;
    }
  }
  return undefined;
}

/**
 * Turns an index path inside a section ("residences.2.verifierName", as
 * completion issues and walkAnswers report it) into the DOM id of the element
 * to scroll to, and the entry ids that must be expanded to show it. Stops at
 * the deepest part that still exists, so a stale path still lands nearby.
 */
export function resolveTarget(sectionId: string, fields: Field[], sectionScope: Scope, path: string): { elementId?: string; open: string[] } {
  const segs = path.split('.').filter(Boolean);
  const open: string[] = [];
  let scope = sectionScope;
  let storePath: Path = [sectionId];
  let elementId: string | undefined;
  for (let i = 0; i < segs.length; i++) {
    const f = findInScope(fields, segs[i]);
    if (!f) break;
    elementId = `${domId(storePath, f.id)}-wrap`;
    if (f.kind !== 'list' || i + 1 >= segs.length) continue;
    const entries = scope[f.id];
    const entry = Array.isArray(entries) ? (entries[Number(segs[i + 1])] as Scope | undefined) : undefined;
    if (!entry || typeof entry !== 'object' || !entry._id) break;
    const eid = String(entry._id);
    open.push(eid);
    elementId = `entry-${eid}`;
    storePath = [...storePath, f.id, eid];
    scope = entry;
    fields = f.fields;
    i++;
  }
  return { elementId, open };
}
