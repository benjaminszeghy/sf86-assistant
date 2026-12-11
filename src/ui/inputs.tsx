/** Small controlled inputs used by the field renderer. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { COUNTRIES, US_STATES, APO_STATES } from '../schema/places';

type OnChange<T> = (v: T) => void;

export function TextInput(props: {
  id: string;
  value: string | undefined;
  onChange: OnChange<string | undefined>;
  type?: string;
  inputMode?: string;
  placeholder?: string;
  disabled?: boolean;
  autoComplete?: string;
  label?: string;
}) {
  return (
    <input
      id={props.id}
      class="input"
      type={(props.type ?? 'text') as 'text'}
      inputMode={props.inputMode as never}
      placeholder={props.placeholder}
      disabled={props.disabled}
      autoComplete={props.autoComplete ?? 'off'}
      aria-label={props.label}
      value={props.value ?? ''}
      onInput={(e) => {
        const v = (e.target as HTMLInputElement).value;
        props.onChange(v === '' ? undefined : v);
      }}
    />
  );
}

export function TextArea(props: { id: string; value: string | undefined; onChange: OnChange<string | undefined>; disabled?: boolean }) {
  return (
    <textarea
      id={props.id}
      class="input textarea"
      rows={3}
      disabled={props.disabled}
      value={props.value ?? ''}
      onInput={(e) => {
        const v = (e.target as HTMLTextAreaElement).value;
        props.onChange(v === '' ? undefined : v);
      }}
    />
  );
}

export function Select(props: {
  id: string;
  value?: string;
  onChange: OnChange<string | undefined>;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <select
      id={props.id}
      class="input select"
      disabled={props.disabled}
      aria-label={props.label}
      value={props.value ?? ''}
      onChange={(e) => {
        const v = (e.target as HTMLSelectElement).value;
        props.onChange(v === '' ? undefined : v);
      }}
    >
      <option value="">{props.placeholder ?? 'Select…'}</option>
      {props.options.map((o) => (
        <option value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

const countryOptions = COUNTRIES.map((c) => ({ value: c, label: c }));

export function CountrySelect(props: { id: string; value?: string; onChange: OnChange<string | undefined>; disabled?: boolean; label?: string }) {
  return <Select {...props} options={countryOptions} placeholder="Select country…" />;
}

export function StateSelect(props: { id: string; value?: string; onChange: OnChange<string | undefined>; disabled?: boolean; label?: string }) {
  return <Select {...props} options={US_STATES} placeholder="Select state…" />;
}

export function ApoStateSelect(props: { id: string; value?: string; onChange: OnChange<string | undefined>; disabled?: boolean; label?: string }) {
  return <Select {...props} options={APO_STATES} placeholder="State code…" />;
}

export function Check(props: { checked: boolean; onChange: OnChange<boolean>; label: string; disabled?: boolean }) {
  return (
    <label class="check">
      <input
        type="checkbox"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(e) => props.onChange((e.target as HTMLInputElement).checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

/**
 * Month/Year entry as two boxes (MM / YYYY). Stores "YYYY-MM" once both parts are
 * valid; partial input stays local so typing is never interrupted. Works in every
 * browser, unlike <input type="month">.
 */
export function MonthInput(props: { id: string; value?: string; onChange: OnChange<string | undefined>; disabled?: boolean; label: string }) {
  const parse = (v?: string) => {
    const m = v ? /^(\d{4})-(\d{2})/.exec(v) : null;
    return m ? { mm: m[2], yyyy: m[1] } : { mm: '', yyyy: '' };
  };
  const [draft, setDraft] = useState(parse(props.value));
  // The last value this input itself emitted. Any other change came from
  // outside (import, clear, gap fill) and replaces the local draft.
  const emitted = useRef(props.value);
  const yearRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (props.value !== emitted.current) {
      emitted.current = props.value;
      setDraft(parse(props.value));
    }
  }, [props.value]);

  const commit = (next: { mm: string; yyyy: string }) => {
    setDraft(next);
    const mm = Number(next.mm);
    const yyyy = Number(next.yyyy);
    const valid = next.yyyy.length === 4 && next.mm !== '' && mm >= 1 && mm <= 12 && yyyy >= 1900 && yyyy <= 2100;
    const value = valid ? `${next.yyyy}-${String(mm).padStart(2, '0')}` : undefined;
    if (value !== emitted.current) {
      emitted.current = value;
      props.onChange(value);
    }
  };

  return (
    <span class="month-input" role="group" aria-label={props.label}>
      <input
        id={props.id}
        class="input mm"
        inputMode="numeric"
        maxLength={2}
        placeholder="MM"
        aria-label={`${props.label} month`}
        disabled={props.disabled}
        value={draft.mm}
        onInput={(e) => {
          const mm = (e.target as HTMLInputElement).value.replace(/\D/g, '');
          commit({ ...draft, mm });
          // Two digits typed: move on to the year, like a paper form's boxes.
          if (mm.length === 2 && (e as InputEvent).inputType?.startsWith('insert')) yearRef.current?.focus();
        }}
      />
      <span class="slash">/</span>
      <input
        ref={yearRef}
        class="input yyyy"
        inputMode="numeric"
        maxLength={4}
        placeholder="YYYY"
        aria-label={`${props.label} year`}
        disabled={props.disabled}
        value={draft.yyyy}
        onInput={(e) => commit({ ...draft, yyyy: (e.target as HTMLInputElement).value.replace(/\D/g, '') })}
      />
    </span>
  );
}

export function DayInput(props: { id: string; value?: string; onChange: OnChange<string | undefined>; disabled?: boolean; label: string }) {
  return (
    <input
      id={props.id}
      class="input"
      type="date"
      aria-label={props.label}
      disabled={props.disabled}
      min="1900-01-01"
      max="2100-12-31"
      value={props.value ?? ''}
      onInput={(e) => {
        const v = (e.target as HTMLInputElement).value;
        props.onChange(v === '' ? undefined : v);
      }}
    />
  );
}
