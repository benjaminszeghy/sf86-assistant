import { describe, expect, it } from 'vitest';
import { getState, replaceAnswers, setValue, updateSettings } from '../src/store/store';

describe('Trust this browser', () => {
  it('forgets sensitive numbers as soon as trust is turned off', () => {
    updateSettings({ trusted: true });
    setValue(['4', 'ssn'], '123456789');
    expect(getState().answers['4']?.ssn).toBe('123456789');
    updateSettings({ trusted: false });
    expect(getState().answers['4']?.ssn).toBeUndefined();
  });

  it('drops sensitive numbers from an uploaded file while the browser is not trusted', () => {
    updateSettings({ trusted: false });
    replaceAnswers({ '4': { ssn: '123456789' }, '1': { fullName: { last: 'Doe' } } });
    expect(getState().answers['4']?.ssn).toBeUndefined();
    expect(getState().answers['1']?.fullName).toEqual({ last: 'Doe' });
  });

  it('keeps them from an uploaded file when the browser is trusted', () => {
    updateSettings({ trusted: true });
    replaceAnswers({ '4': { ssn: '123456789' } });
    expect(getState().answers['4']?.ssn).toBe('123456789');
    updateSettings({ trusted: false });
  });
});

describe('no network code in the app', () => {
  const sources = import.meta.glob<string>(['../src/**/*.{ts,tsx,css}', '../index.html'], { query: '?raw', import: 'default', eager: true });

  const forbidden = [
    /\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /\bWebSocket\b/, /\bEventSource\b/, /serviceWorker/, /RTCPeerConnection/,
    /\bnew Worker\b/, /document\.cookie/, /dangerouslySetInnerHTML/, /\.innerHTML\s*=/, /\beval\s*\(/, /new Function\s*\(/,
    /@import\s+url\(\s*["']?https?:/, /from\s+["']https?:/,
  ];

  it('found the source files', () => expect(Object.keys(sources).length).toBeGreaterThan(40));

  it.each(Object.entries(sources))('%s sends nothing over the network', (_name, text) => {
    for (const re of forbidden) expect(text, String(re)).not.toMatch(re);
  });
});
