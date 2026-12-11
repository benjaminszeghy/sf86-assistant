import { useEffect, useId, useRef, useState } from 'preact/hooks';
import type { Help } from '../schema/types';

/** Info button that opens the form's instruction text (and an optional plain-language note). */
export function HelpTip({ help, label }: { help?: Help; label: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (!help || (!help.form && !help.note)) return null;
  return (
    <span class="helptip" ref={ref}>
      <button
        type="button"
        class="helptip-btn"
        aria-label={`Help: ${label}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        i
      </button>
      {open && (
        <span class="helptip-pop" id={id} role="note">
          <HelpBody help={help} />
        </span>
      )}
    </span>
  );
}

export function HelpBody({ help }: { help: Help }) {
  return (
    <>
      {help.form && (
        <span class="help-form">
          <span class="help-kicker">From the SF-86 instructions</span>
          {help.form.split('\n\n').map((p) => (
            <span class="help-para">{p}</span>
          ))}
        </span>
      )}
      {help.note && (
        <span class="help-note">
          <span class="help-kicker">In plain terms</span>
          <span class="help-para">{help.note}</span>
        </span>
      )}
    </>
  );
}
