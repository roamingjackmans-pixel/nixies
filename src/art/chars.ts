// People on the overworld: sprites drawn from a small description (skin, hair, clothes, hat), in four directions,
// with a walk that puts one foot forward and then the other. A body is 16 x 20; above it the sprite keeps CH_TOP
// empty rows for whatever sits on the head (hair, a bun, a cap, a top hat), so nothing is cut off at the top.
import { Raster, hex, lighten, mix, type Col } from './raster';

export interface Look {
  skin: string;
  hair: string;
  /** short, long, bald, bun, spiky, pony */
  style: string;
  top: string;
  bottom: string;
  /** cap, beanie, tophat, visor, hood, crown or none */
  hat?: string;
  hatColor?: string;
  /** tie, apron, coat, scarf, glasses, beard, flashy (stripes on the top and the legs, and shades, all in `trim`) */
  extra?: string;
  /** flashy: the colour of the stripes and the shades */
  trim?: string;
}

/** the Fighting Addicts' blaze orange, one in every Master Tamer's hall: each loud in his own way */
const BLAZE = '#ff8a10';

const SKINS = ['#f8d0a8', '#e8b088', '#c88858', '#a06840', '#784828', '#f8dcc0'];

export const LOOKS: Record<string, Look> = {
  player0: { skin: SKINS[0]!, hair: '#503828', style: 'short', top: '#e84848', bottom: '#3858a8', hat: 'cap', hatColor: '#e84848' },
  player1: { skin: SKINS[1]!, hair: '#703020', style: 'pony', top: '#48a8a0', bottom: '#584878', hat: 'visor', hatColor: '#f8f8f8' },
  mom: { skin: SKINS[0]!, hair: '#a05838', style: 'bun', top: '#f0a0b8', bottom: '#787088', extra: 'apron' },
  professor: { skin: SKINS[1]!, hair: '#c8c8d0', style: 'bun', top: '#f8f8f8', bottom: '#586078', extra: 'coat' },
  rival: { skin: SKINS[0]!, hair: '#f0d060', style: 'spiky', top: '#383848', bottom: '#c8c8d0', extra: 'scarf' },
  dale: { skin: SKINS[2]!, hair: '#383030', style: 'short', top: '#f890a8', bottom: '#f8f8f8', hat: 'cap', hatColor: '#f8f8f8', extra: 'apron' },
  clerk: { skin: SKINS[1]!, hair: '#604030', style: 'short', top: '#4888d8', bottom: '#484858', extra: 'apron' },
  kid: { skin: SKINS[0]!, hair: '#805028', style: 'spiky', top: '#f8d040', bottom: '#4878c8', hat: 'cap', hatColor: '#4878c8' },
  girl: { skin: SKINS[5]!, hair: '#d85888', style: 'pony', top: '#f8a0c0', bottom: '#8868c8' },
  jogger: { skin: SKINS[3]!, hair: '#282020', style: 'short', top: '#58d878', bottom: '#282838', hat: 'visor', hatColor: '#f8f8f8' },
  gymbro: { skin: SKINS[2]!, hair: '#483020', style: 'spiky', top: '#f8f8f8', bottom: '#c83838' },
  barista: { skin: SKINS[5]!, hair: '#586848', style: 'bun', top: '#385848', bottom: '#383838', extra: 'apron' },
  winemom: { skin: SKINS[0]!, hair: '#e8c070', style: 'long', top: '#b83868', bottom: '#f8f0e0' },
  retiree: { skin: SKINS[1]!, hair: '#d8d8e0', style: 'bald', top: '#a8c8a0', bottom: '#b8a888', extra: 'glasses' },
  hiker: { skin: SKINS[2]!, hair: '#705838', style: 'short', top: '#688848', bottom: '#a88858', hat: 'cap', hatColor: '#b8a060', extra: 'beard' },
  goth: { skin: SKINS[5]!, hair: '#201828', style: 'long', top: '#282030', bottom: '#382848', extra: 'none' },
  influencer: { skin: SKINS[1]!, hair: '#f8a8d0', style: 'long', top: '#f8f8f8', bottom: '#f8c8d8', hat: 'visor', hatColor: '#f8d040' },
  angler: { skin: SKINS[3]!, hair: '#484038', style: 'short', top: '#d8c088', bottom: '#587088', hat: 'cap', hatColor: '#688848', extra: 'beard' },
  intern: { skin: SKINS[0]!, hair: '#604838', style: 'short', top: '#f8f8f8', bottom: '#485878', extra: 'tie' },
  manager: { skin: SKINS[1]!, hair: '#383030', style: 'short', top: '#586890', bottom: '#384058', extra: 'tie' },
  exec: { skin: SKINS[0]!, hair: '#c8c8d0', style: 'short', top: '#282838', bottom: '#282838', extra: 'tie' },
  ceo: { skin: SKINS[0]!, hair: '#f0f0f8', style: 'spiky', top: '#f8f8f8', bottom: '#f8f8f8', extra: 'tie' },
  biker: { skin: SKINS[2]!, hair: '#201818', style: 'bald', top: '#282828', bottom: '#384868', extra: 'beard' },
  nerd: { skin: SKINS[5]!, hair: '#483828', style: 'short', top: '#78a8d8', bottom: '#786850', extra: 'glasses' },
  chef: { skin: SKINS[1]!, hair: '#383030', style: 'short', top: '#f8f8f8', bottom: '#484848', hat: 'tophat', hatColor: '#f8f8f8' },
  ranger: { skin: SKINS[3]!, hair: '#503020', style: 'pony', top: '#588858', bottom: '#786848', hat: 'cap', hatColor: '#486848' },
  skier: { skin: SKINS[0]!, hair: '#d8b060', style: 'short', top: '#48a8e8', bottom: '#f8f8f8', hat: 'beanie', hatColor: '#e84858', extra: 'scarf' },
  miner: { skin: SKINS[2]!, hair: '#383028', style: 'short', top: '#c88838', bottom: '#585048', hat: 'cap', hatColor: '#f8d040' },
  witch: { skin: SKINS[5]!, hair: '#8858c8', style: 'long', top: '#483868', bottom: '#382848', hat: 'tophat', hatColor: '#483868' },
  punk: { skin: SKINS[0]!, hair: '#58d858', style: 'spiky', top: '#282828', bottom: '#a83848' },
  swimmer: { skin: SKINS[3]!, hair: '#383030', style: 'short', top: SKINS[3]!, bottom: '#3888d8', hat: 'beanie', hatColor: '#f8f8f8' },
  monk: { skin: SKINS[2]!, hair: '#383030', style: 'bald', top: '#e89838', bottom: '#c87828' },
  hoa: { skin: SKINS[0]!, hair: '#e8d8a0', style: 'bun', top: '#58a8a8', bottom: '#f8f8f8', extra: 'glasses' },
  podcaster: { skin: SKINS[1]!, hair: '#604838', style: 'long', top: '#585858', bottom: '#383838', hat: 'beanie', hatColor: '#383838', extra: 'beard' },
  wrestler: { skin: SKINS[3]!, hair: '#282020', style: 'bald', top: '#c83838', bottom: '#f8d040', extra: 'beard' },
  librarian: { skin: SKINS[5]!, hair: '#383040', style: 'bun', top: '#584868', bottom: '#383040', extra: 'glasses' },
  crossfit: { skin: SKINS[2]!, hair: '#d8a848', style: 'spiky', top: '#282828', bottom: '#58c8e8' },
  champion: { skin: SKINS[1]!, hair: '#c8c8d0', style: 'long', top: '#b83848', bottom: '#f8f8f8', hat: 'crown', hatColor: '#f8d040' },
  elite1: { skin: SKINS[4]!, hair: '#f8f8f8', style: 'short', top: '#3878a8', bottom: '#283858', extra: 'coat' },
  elite2: { skin: SKINS[0]!, hair: '#c83838', style: 'long', top: '#383838', bottom: '#783838' },
  elite3: { skin: SKINS[2]!, hair: '#383030', style: 'bun', top: '#58a868', bottom: '#f8f0d8', extra: 'glasses' },
  elite4: { skin: SKINS[5]!, hair: '#5868c8', style: 'spiky', top: '#f8f8f8', bottom: '#5868c8', extra: 'scarf' },
  trader: { skin: SKINS[3]!, hair: '#484038', style: 'short', top: '#786050', bottom: '#484038', hat: 'hood', hatColor: '#585060', extra: 'coat' },
  baby: { skin: SKINS[0]!, hair: '#a07040', style: 'bald', top: '#a8d8f8', bottom: '#a8d8f8' },
  jerry: { skin: SKINS[4]!, hair: '#b8b8c0', style: 'short', top: '#6848a0', bottom: '#30303c', extra: 'beard' },
  nanny: { skin: SKINS[3]!, hair: '#e8e0f0', style: 'bun', top: '#58b8a0', bottom: '#f8f0e0', extra: 'apron' },
  addict1: { skin: SKINS[0]!, hair: '#58e858', style: 'spiky', top: BLAZE, bottom: '#ffb040', hat: 'tophat', hatColor: BLAZE, extra: 'flashy', trim: '#f848c8' },
  addict2: { skin: SKINS[2]!, hair: '#f848c8', style: 'long', top: BLAZE, bottom: '#ff6a00', hat: 'visor', hatColor: '#58e8f8', extra: 'flashy', trim: '#58e8f8' },
  addict3: { skin: SKINS[1]!, hair: '#a858f8', style: 'pony', top: BLAZE, bottom: '#ffc848', hat: 'crown', hatColor: '#f8f048', extra: 'flashy', trim: '#a858f8' },
  addict4: { skin: SKINS[3]!, hair: '#f8f048', style: 'spiky', top: BLAZE, bottom: '#ff6a00', hat: 'beanie', hatColor: '#58e858', extra: 'flashy', trim: '#58e858' },
  addict5: { skin: SKINS[5]!, hair: '#48a8f8', style: 'bun', top: BLAZE, bottom: '#ffb040', hat: 'tophat', hatColor: '#48a8f8', extra: 'flashy', trim: '#48e8a8' },
  addict6: { skin: SKINS[4]!, hair: '#f85858', style: 'short', top: BLAZE, bottom: '#ffc848', hat: 'cap', hatColor: '#f848c8', extra: 'flashy', trim: '#f8f048' },
  addict7: { skin: SKINS[2]!, hair: '#f8f8f8', style: 'long', top: BLAZE, bottom: '#ff6a00', hat: 'crown', hatColor: BLAZE, extra: 'flashy', trim: '#48a8f8' },
  addict9: { skin: SKINS[3]!, hair: '#f848c8', style: 'bun', top: BLAZE, bottom: '#ff6a00', hat: 'cap', hatColor: '#58e8f8', extra: 'flashy', trim: '#58e858' },
  addict8: { skin: SKINS[0]!, hair: '#58e8f8', style: 'spiky', top: BLAZE, bottom: '#ffb040', hat: 'tophat', hatColor: '#a858f8', extra: 'flashy', trim: '#f8f048' },
};

export const CH_W = 16;
/** rows kept free above the body: the tallest thing worn (the top hat) rises five rows over the head, plus its outline */
export const CH_TOP = 6;
/** the whole sprite. Whoever draws one puts it CH_TOP higher than where the body should be. */
export const CH_H = 20 + CH_TOP;

/** dir: 0 down, 1 up, 2 left, 3 right; frame: 0 standing, 1 a step with one foot, 2 a step with the other */
export function drawChar(look: Look, dir: number, frame: number): Raster {
  const r = new Raster(CH_W, CH_H);
  const skin = hex(look.skin);
  const skinD = mix(skin, hex('#804030'), 0.3);
  const hair = hex(look.hair);
  const hairL = lighten(hair, 0.3);
  const top = hex(look.top);
  const topD = mix(top, 0xff000000, 0.25);
  const shoe = hex('#383038');
  // the side view below is drawn facing left (eye and cap brim on the left), so facing right is the mirror image
  const flip = dir === 3;
  const side = dir >= 2;
  const up = dir === 1;
  // everything below is written in body rows (0 is the top of a bare head's outline, 19 the soles)
  const put = (x: number, y: number, c: Col): void => r.set(flip ? 15 - x : x, y + CH_TOP, c);
  const box = (x: number, y: number, w: number, h: number, c: Col): void => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c);
  };
  // A step is one frame: 1 puts one foot forward, 2 the other, and the walk passes through standing (0) in between.
  // The body dips a pixel while the legs are apart.
  const stride = frame === 1 || frame === 2;
  const by = 9 + (stride ? 1 : 0);
  const hip = by + 6;
  const pants = hex(look.bottom);
  const pantsD = mix(pants, 0xff000000, 0.35);
  // legs
  if (side) {
    if (!stride) {
      box(8, 15, 3, 3, pantsD);
      box(6, 15, 3, 3, pants);
      box(6, 18, 5, 1, shoe);
    } else {
      // frame 1: the near leg strides ahead and the far (darker) one trails with its heel up; frame 2: they swap
      const lead = frame === 1 ? pants : pantsD;
      const trail = frame === 1 ? pantsD : pants;
      box(8, hip, 3, 1, trail);
      box(9, hip + 1, 3, 1, shoe);
      box(5, hip, 3, 1, lead);
      box(4, hip + 1, 3, 1, lead);
      box(3, hip + 2, 4, 1, shoe);
    }
  } else if (!stride) {
    box(5, 15, 6, 3, pants);
    box(5, 18, 6, 1, shoe);
  } else {
    // seen from the front or the back, the foot nearer the camera is planted low and wide, the other one lifted
    // behind it: frame 1 plants the foot on the left of the picture, frame 2 the one on the right
    const low = frame === 1 ? 5 : 8;
    const high = frame === 1 ? 8 : 5;
    box(high, hip, 3, 1, pantsD);
    box(high, hip + 1, 3, 1, shoe);
    box(low, hip, 3, 2, pants);
    box(frame === 1 ? 4 : 8, hip + 2, 4, 1, shoe);
  }
  // body; the arms go on after the apron and the coat, so they swing in front of both
  const farArm = (x: number): void => {
    put(x, by + 3, mix(top, 0xff000000, 0.4));
    put(x, by + 4, skinD);
  };
  if (side) {
    // the far arm swings the other way to the near one: only its hand shows, past the edge of the body
    if (stride) farArm(frame === 1 ? 4 : 11);
    box(5, by, 6, 6, top);
    box(5, by, 1, 6, topD);
  } else box(5, by, 6, 6, top);
  const trim = hex(look.trim ?? '#f8f8f8');
  if (look.extra === 'flashy') {
    // loud stripes across the top, and down the outside of each leg
    box(5, by + 1, 6, 1, trim);
    box(5, by + 4, 6, 1, trim);
    // (only standing: mid-stride the legs are all over the place, and so would the stripes be)
    if (!stride && !side) {
      box(5, hip, 1, 3, trim);
      box(10, hip, 1, 3, trim);
    } else if (!stride) box(6, hip, 1, 3, trim);
  }
  if (look.extra === 'apron' && !up) box(side ? 8 : 6, by + 1, side ? 3 : 4, 5, hex('#f8f8f8'));
  if (look.extra === 'coat') {
    box(side ? 5 : 4, by + 4, side ? 6 : 8, 4, top);
    if (!up && !side) box(7, by, 2, 6, hex('#d0d8e0'));
  }
  if (side) {
    // each arm swings against its own leg: back while the near leg leads (frame 1), forward when it trails
    const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    if (!sw) {
      box(7, by + 1, 2, 4, topD);
      box(7, by + 5, 2, 1, skin);
    } else {
      box(7, by + 1, 2, 1, topD);
      box(7 + sw, by + 2, 2, 2, topD);
      box(7 + sw * 2, by + 4, 2, 1, skin);
    }
  } else {
    // the arm on the side of the planted foot is drawn short (swung away from the camera), the other one long
    const arm = (x: number, swing: number): void => {
      box(x, by, 1, 5 + swing, topD);
      put(x, by + 5 + swing, skin);
    };
    const sw = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    arm(4, sw);
    arm(11, -sw);
  }
  if (look.extra === 'tie' && !up && !side) {
    put(7, by, hex('#f8f8f8'));
    put(8, by, hex('#f8f8f8'));
    box(7, by + 1, 2, 3, hex('#c03040'));
  }
  if (look.extra === 'scarf') box(side ? 5 : 4, by, side ? 6 : 8, 2, hex('#e85848'));
  // head
  const hy = by - 8;
  box(4, hy + 1, 8, 7, skin);
  box(5, hy, 6, 9, skin);
  box(5, hy + 8, 6, 1, skinD);
  // hair
  const st = look.style;
  if (st !== 'bald') {
    box(4, hy, 8, 3, hair);
    box(5, hy - 1, 6, 1, hair);
    box(6, hy, 3, 1, hairL);
    if (up) box(4, hy, 8, st === 'short' || st === 'spiky' ? 6 : 8, hair);
    else if (side) {
      box(8, hy, 4, 6, hair);
      if (st === 'long') box(9, hy + 5, 3, 5, hair);
    } else {
      put(4, hy + 3, hair);
      put(11, hy + 3, hair);
      if (st === 'long') {
        box(3, hy + 2, 2, 8, hair);
        box(11, hy + 2, 2, 8, hair);
      }
    }
    if (st === 'spiky') for (const x of [4, 7, 10]) put(x, hy - 2, hair);
    if (st === 'bun') box(side ? 10 : 6, hy - 3, side ? 3 : 4, 2, hair);
    if (st === 'pony') {
      if (side) box(11, hy + 2, 3, 5, hair);
      else if (up) box(6, hy + 6, 4, 5, hair);
      else box(11, hy + 1, 2, 6, hair);
    }
  } else if (up) box(5, hy, 6, 2, skinD);
  // face
  if (!up) {
    const ey = hy + 4;
    if (side) {
      put(5, ey, hex('#282028'));
      put(5, ey + 1, hex('#282028'));
      if (look.extra === 'glasses') box(4, ey - 1, 3, 3, hex('#383848'));
      if (look.extra === 'flashy') box(4, ey, 3, 2, trim);
      if (look.extra === 'beard') box(4, ey + 2, 4, 3, hair);
    } else {
      put(6, ey, hex('#282028'));
      put(6, ey + 1, hex('#282028'));
      put(9, ey, hex('#282028'));
      put(9, ey + 1, hex('#282028'));
      if (look.extra === 'glasses') {
        box(5, ey - 1, 3, 3, hex('#383848'));
        box(8, ey - 1, 3, 3, hex('#383848'));
        put(6, ey, hex('#c8e8f8'));
        put(9, ey, hex('#c8e8f8'));
      }
      if (look.extra === 'flashy') {
        // big shades in the trim colour, with a glint
        box(4, ey, 3, 2, trim);
        box(9, ey, 3, 2, trim);
        put(7, ey, trim);
        put(8, ey, trim);
        put(4, ey, hex('#f8f8f8'));
        put(9, ey, hex('#f8f8f8'));
      }
      if (look.extra === 'beard') {
        box(5, ey + 3, 6, 2, hair);
        put(4, ey + 2, hair);
        put(11, ey + 2, hair);
      } else {
        put(5, ey + 2, hex('#f8a0a0'));
        put(10, ey + 2, hex('#f8a0a0'));
      }
    }
  }
  // hats
  const hc = hex(look.hatColor ?? look.top);
  switch (look.hat) {
    case 'cap':
      box(4, hy - 1, 8, 3, hc);
      box(5, hy - 2, 6, 1, hc);
      if (side) box(2, hy + 1, 3, 1, hc);
      else if (!up) box(4, hy + 2, 8, 1, mix(hc, 0xff000000, 0.25));
      break;
    case 'visor':
      box(4, hy + 1, 8, 1, hc);
      if (side) box(2, hy + 2, 3, 1, hc);
      else if (!up) box(4, hy + 2, 8, 1, mix(hc, 0xff000000, 0.2));
      break;
    case 'beanie':
      box(4, hy - 1, 8, 4, hc);
      box(5, hy - 2, 6, 1, hc);
      box(7, hy - 3, 2, 1, lighten(hc, 0.5));
      break;
    case 'tophat':
      box(5, hy - 5, 6, 5, hc);
      box(3, hy, 10, 1, hc);
      box(5, hy - 1, 6, 1, mix(hc, hex('#c03040'), 0.6));
      break;
    case 'hood':
      box(3, hy - 1, 10, 4, hc);
      box(3, hy + 2, 2, 7, hc);
      box(11, hy + 2, 2, 7, hc);
      if (up) box(4, hy, 8, 9, hc);
      break;
    case 'crown':
      box(4, hy - 1, 8, 2, hc);
      for (const x of [4, 7, 8, 11]) put(x, hy - 2, hc);
      put(7, hy, hex('#e03050'));
      break;
    default:
      break;
  }
  r.outline(hex('#282030'));
  return r;
}

/** the "!" that pops over a tamer who has spotted you */
export function drawAlert(): Raster {
  const r = new Raster(12, 14);
  r.poly([[1, 0], [11, 0], [11, 9], [7, 9], [6, 13], [5, 9], [1, 9]], hex('#f8f8f8'));
  r.rect(5, 2, 2, 4, hex('#e03030'));
  r.rect(5, 7, 2, 1, hex('#e03030'));
  r.outline(hex('#282030'));
  return r;
}
