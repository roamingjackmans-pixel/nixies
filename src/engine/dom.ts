// The few places the game needs real text fields (names, signing in): small HTML panels over the canvas.
import { setTyping } from './input';

const CSS = `
.nx-veil{position:fixed;inset:0;background:rgba(16,20,32,.72);display:flex;align-items:center;justify-content:center;z-index:50;font-family:ui-monospace,Consolas,monospace}
.nx-panel{background:#f8f8f8;border:4px solid #70a0c8;outline:3px solid #404858;border-radius:10px;padding:16px 18px;min-width:min(86vw,320px);max-width:92vw;color:#404858;box-shadow:0 6px 0 #283040}
.nx-panel h2{margin:0 0 10px;font-size:18px;letter-spacing:1px}
.nx-panel p{margin:6px 0;font-size:13px;line-height:1.35}
.nx-panel input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:9px 10px;margin:5px 0;border:2px solid #a8b8c8;border-radius:6px;background:#fff;color:#283040}
.nx-panel input:focus{outline:none;border-color:#e04848}
.nx-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.nx-btn{flex:1;font:inherit;font-size:14px;font-weight:700;padding:10px 12px;border:2px solid #404858;border-radius:6px;background:#d8e8f8;color:#283040;cursor:pointer;min-height:44px}
.nx-btn.primary{background:#e04848;color:#fff;border-color:#802828}
.nx-btn:disabled{opacity:.5}
.nx-err{color:#c03030;min-height:1.2em;font-size:13px}
.nx-link{background:none;border:none;color:#3868b0;text-decoration:underline;font:inherit;font-size:13px;cursor:pointer;padding:6px 0}
`;
let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.append(s);
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids);
  return el;
}

export interface Panel {
  veil: HTMLDivElement;
  body: HTMLDivElement;
  close(): void;
}

/** an empty panel over the game; keys go to the page until it is closed */
export function openPanel(title: string): Panel {
  style();
  const body = h('div', { class: 'nx-panel' });
  if (title) body.append(h('h2', {}, title));
  const veil = h('div', { class: 'nx-veil' }, body);
  document.body.append(veil);
  setTyping(true);
  return {
    veil,
    body,
    close() {
      veil.remove();
      setTyping(false);
    },
  };
}

export function button(label: string, onClick: () => void, primary = false): HTMLButtonElement {
  const b = h('button', { class: primary ? 'nx-btn primary' : 'nx-btn', type: 'button' }, label);
  b.addEventListener('click', onClick);
  return b;
}

/** ask for a short piece of text; resolves null if cancelled */
export function promptText(title: string, label: string, initial = '', maxLen = 12, allowCancel = true): Promise<string | null> {
  return new Promise((res) => {
    const p = openPanel(title);
    const input = h('input', { type: 'text', maxlength: String(maxLen), value: initial, 'aria-label': label, autocomplete: 'off', spellcheck: 'false' });
    const err = h('div', { class: 'nx-err' });
    const done = (v: string | null): void => {
      p.close();
      res(v);
    };
    const ok = (): void => {
      const v = input.value.replace(/[^\x20-\x7e]/g, '').trim();
      if (!v) {
        err.textContent = 'Type at least one letter.';
        return;
      }
      done(v.slice(0, maxLen));
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') ok();
      if (e.key === 'Escape' && allowCancel) done(null);
    });
    const row = h('div', { class: 'nx-row' }, button('OK', ok, true));
    if (allowCancel) row.append(button('Cancel', () => done(null)));
    p.body.append(h('p', {}, label), input, err, row);
    setTimeout(() => {
      input.focus();
      input.select();
    }, 30);
  });
}
