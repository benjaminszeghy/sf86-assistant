import { render } from 'preact';
import { App } from './ui/App';
import './ui/styles.css';

const root = document.getElementById('app')!;
// index.html ships a plain-HTML description of the tool inside #app for crawlers and no-JS visitors; the app replaces it.
root.replaceChildren();

if (window.top !== window.self) {
  // Never run inside another site's frame: that page could overlay or mimic the app.
  // (GitHub Pages cannot send a frame-ancestors header, so the app checks for itself.)
  root.textContent = 'SF86 Assistant only runs in its own tab. ';
  const a = document.createElement('a');
  a.href = window.location.href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = 'Open it in a new tab.';
  root.append(a);
} else {
  render(<App />, root);
}
