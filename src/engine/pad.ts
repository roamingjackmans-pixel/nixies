// The on-screen buttons for phones and tablets: a D-pad, A, B and Menu. In portrait they sit under the game; in
// landscape they float over its corners. They also resize the game to the biggest whole-pixel scale that fits.
import { fitScreen, screen } from './gfx';
import { onTouchSeen, press, release, touchSeen, type Btn } from './input';
import { unlockAudio } from './audio';

const CSS = `
html,body{margin:0;height:100%;background:#101018;overflow:hidden;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}
#game{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
#game.portrait{justify-content:flex-start;padding-top:max(6px,env(safe-area-inset-top))}
#screen{box-shadow:0 0 0 3px #283040,0 0 0 6px #181820;border-radius:2px}
#pad{display:none;position:fixed;left:0;right:0;bottom:0;pointer-events:none;padding:0 max(14px,env(safe-area-inset-left)) max(18px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-right))}
#pad.on{display:flex;justify-content:space-between;align-items:flex-end}
#pad .dpad{position:relative;width:148px;height:148px;pointer-events:auto}
#pad .btns{position:relative;width:150px;height:150px;pointer-events:auto}
#pad button{position:absolute;border:none;background:rgba(216,224,240,.26);color:#f0f4ff;font:700 17px ui-monospace,Consolas,monospace;border-radius:14px;touch-action:none;-webkit-tap-highlight-color:transparent}
#pad button.down{background:rgba(248,208,64,.6)}
#pad .u{left:50px;top:0;width:48px;height:52px}
#pad .d{left:50px;top:96px;width:48px;height:52px}
#pad .l{left:0;top:50px;width:52px;height:48px}
#pad .r{left:96px;top:50px;width:52px;height:48px}
#pad .a{right:0;top:22px;width:68px;height:68px;border-radius:50%;background:rgba(232,72,72,.5)}
#pad .b{right:78px;top:66px;width:60px;height:60px;border-radius:50%;background:rgba(72,136,232,.5)}
#pad .m{right:8px;top:104px;width:62px;height:34px;font-size:12px;border-radius:17px}
#game.portrait ~ #pad button{background:rgba(216,224,240,.18)}
#game.portrait ~ #pad .a{background:rgba(232,72,72,.7)}
#game.portrait ~ #pad .b{background:rgba(72,136,232,.7)}
`;

let padEl: HTMLDivElement | null = null;
let force = false;

function make(cls: string, label: string, b: Btn): HTMLButtonElement {
  const el = document.createElement('button');
  el.className = cls;
  el.textContent = label;
  el.setAttribute('aria-label', b);
  const id = `pad-${cls}`;
  const down = (e: Event): void => {
    e.preventDefault();
    unlockAudio();
    press(b, id);
    el.classList.add('down');
  };
  const up = (e: Event): void => {
    e.preventDefault();
    release(b, id);
    el.classList.remove('down');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
}

export function layout(): void {
  const holder = document.getElementById('game');
  if (!holder || !screen) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const showPad = force || touchSeen;
  const portrait = vh > vw * 1.05;
  padEl?.classList.toggle('on', showPad);
  holder.classList.toggle('portrait', portrait && showPad);
  // in portrait the buttons need room underneath; in landscape they overlap the edges of the picture
  const availH = portrait && showPad ? vh - 190 : vh - 8;
  fitScreen(vw - 8, Math.max(160, availH));
}

export function initPad(alwaysShow: boolean): void {
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.append(s);
  padEl = document.createElement('div');
  padEl.id = 'pad';
  const dpad = document.createElement('div');
  dpad.className = 'dpad';
  dpad.append(make('u', '▲', 'up'), make('d', '▼', 'down'), make('l', '◀', 'left'), make('r', '▶', 'right'));
  const btns = document.createElement('div');
  btns.className = 'btns';
  btns.append(make('a', 'A', 'a'), make('b', 'B', 'b'), make('m', 'MENU', 'menu'));
  padEl.append(dpad, btns);
  document.body.append(padEl);
  force = alwaysShow;
  onTouchSeen(layout);
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 200));
  layout();
}

export function setPadAlways(v: boolean): void {
  force = v;
  layout();
}
