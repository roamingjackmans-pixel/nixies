// Sound, all synthesized: short effects and looping chiptunes played by a tiny sequencer (two square voices, a
// triangle bass and a noise drum). No audio files.

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let sfxGain: GainNode | null = null;
let musGain: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
/**
 * Sound and music volume belong to this device, not to a save (2026-12-06): set on the title screen's Settings, kept
 * in the browser, and in force from the first note of the title music, FlashGames included.
 */
const VOL_KEY = 'nixies.volume.v1';
const vol = { sound: 0.7, music: 0.5 };
let volStored = false;
try {
  const v = JSON.parse(localStorage.getItem(VOL_KEY) ?? 'null') as { sound?: unknown; music?: unknown } | null;
  if (v && typeof v.sound === 'number' && typeof v.music === 'number') {
    vol.sound = Math.max(0, Math.min(1, v.sound));
    vol.music = Math.max(0, Math.min(1, v.music));
    volStored = true;
  }
} catch {
  // no storage (a private window): the defaults, for this visit only
}

/** true once this device has a volume of its own (set on Settings, or carried over from an older save) */
export const hasVolume = (): boolean => volStored;

export function volumes(): { sound: number; music: number } {
  return { ...vol };
}

/** set both volumes now and keep them on this device */
export function setVolume(sound: number, music: number): void {
  vol.sound = sound;
  vol.music = music;
  if (sfxGain) sfxGain.gain.value = sound * 0.5;
  if (musGain) musGain.gain.value = music * 0.32;
  volStored = true;
  try {
    localStorage.setItem(VOL_KEY, JSON.stringify(vol));
  } catch {
    // kept for this visit only
  }
}

/** browsers only allow sound after a key or tap: call this from one */
export function unlockAudio(): void {
  if (!ac) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.connect(ac.destination);
    sfxGain = ac.createGain();
    sfxGain.connect(master);
    musGain = ac.createGain();
    musGain.connect(master);
    setVolume(vol.sound, vol.music);
    const len = ac.sampleRate * 0.5;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (wanted) startTune(wanted);
  }
  if (ac.state === 'suspended') void ac.resume();
}

function tone(freq: number, t: number, dur: number, type: OscillatorType, gain: number, out: GainNode, slide = 0): void {
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.setValueAtTime(gain, t + dur * 0.6);
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(t: number, dur: number, gain: number, out: GainNode, hp = 1000): void {
  if (!ac || !noiseBuf) return;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(out);
  s.start(t);
  s.stop(t + dur + 0.02);
}

export type Sfx =
  | 'text' | 'move' | 'select' | 'back' | 'nope' | 'hit' | 'hit2' | 'bigHit' | 'block' | 'dodge' | 'heal' | 'buff' | 'debuff' | 'poison' | 'faint'
  | 'catchToss' | 'wobble' | 'caught' | 'levelUp' | 'evolve' | 'door' | 'bump' | 'grass' | 'alert' | 'item' | 'save' | 'draw' | 'thorn' | 'jump' | 'boom' | 'slash' | 'stamp' | 'coin';

let lastText = 0;
export function sfx(name: Sfx): void {
  if (!ac || !sfxGain || vol.sound <= 0) return;
  const t = ac.currentTime;
  const o = sfxGain;
  switch (name) {
    case 'text':
      if (t - lastText < 0.045) return;
      lastText = t;
      tone(880, t, 0.025, 'square', 0.05, o);
      break;
    case 'move': tone(660, t, 0.04, 'square', 0.1, o); break;
    case 'select': tone(880, t, 0.05, 'square', 0.12, o); tone(1320, t + 0.05, 0.07, 'square', 0.12, o); break;
    case 'back': tone(520, t, 0.05, 'square', 0.1, o); tone(390, t + 0.05, 0.07, 'square', 0.1, o); break;
    case 'nope': tone(180, t, 0.12, 'square', 0.12, o); break;
    case 'hit': noise(t, 0.09, 0.35, o, 800); tone(220, t, 0.08, 'square', 0.12, o, 0.5); break;
    case 'hit2': noise(t, 0.05, 0.25, o, 1600); tone(330, t, 0.05, 'square', 0.1, o, 0.6); break;
    case 'bigHit': noise(t, 0.22, 0.5, o, 300); tone(140, t, 0.2, 'sawtooth', 0.2, o, 0.4); break;
    case 'block': tone(300, t, 0.06, 'triangle', 0.25, o); noise(t, 0.05, 0.15, o, 3000); break;
    case 'dodge': tone(700, t, 0.12, 'sine', 0.15, o, 1.8); break;
    case 'heal': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.06, 0.1, 'triangle', 0.18, o)); break;
    case 'buff': tone(440, t, 0.07, 'square', 0.1, o); tone(554, t + 0.07, 0.07, 'square', 0.1, o); tone(659, t + 0.14, 0.1, 'square', 0.1, o); break;
    case 'debuff': tone(440, t, 0.07, 'square', 0.1, o); tone(370, t + 0.07, 0.07, 'square', 0.1, o); tone(294, t + 0.14, 0.12, 'square', 0.1, o); break;
    case 'poison': tone(196, t, 0.1, 'sawtooth', 0.1, o, 0.8); tone(147, t + 0.1, 0.14, 'sawtooth', 0.1, o, 0.8); break;
    case 'faint': tone(440, t, 0.5, 'square', 0.12, o, 0.2); break;
    case 'catchToss': tone(500, t, 0.18, 'sine', 0.15, o, 2); break;
    case 'wobble': tone(330, t, 0.06, 'square', 0.1, o); tone(262, t + 0.08, 0.06, 'square', 0.1, o); break;
    case 'caught': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.08, 0.14, 'square', 0.12, o)); break;
    case 'levelUp': [523, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.1, 'square', 0.12, o)); break;
    case 'evolve': [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, t + i * 0.1, 0.18, 'triangle', 0.2, o)); break;
    case 'door': noise(t, 0.12, 0.2, o, 500); tone(200, t, 0.1, 'triangle', 0.15, o, 0.7); break;
    case 'bump': tone(110, t, 0.07, 'square', 0.12, o); break;
    case 'grass': noise(t, 0.06, 0.08, o, 4000); break;
    case 'alert': tone(880, t, 0.08, 'square', 0.14, o); tone(1175, t + 0.09, 0.18, 'square', 0.14, o); break;
    case 'item': tone(784, t, 0.07, 'square', 0.12, o); tone(1047, t + 0.07, 0.07, 'square', 0.12, o); tone(1568, t + 0.14, 0.14, 'square', 0.12, o); break;
    case 'save': tone(659, t, 0.08, 'triangle', 0.2, o); tone(988, t + 0.1, 0.16, 'triangle', 0.2, o); break;
    case 'draw': noise(t, 0.04, 0.1, o, 5000); tone(1200, t, 0.03, 'square', 0.05, o); break;
    case 'thorn': noise(t, 0.04, 0.2, o, 3500); tone(900, t, 0.04, 'sawtooth', 0.08, o, 0.5); break;
    case 'jump': tone(300, t, 0.14, 'square', 0.1, o, 2); break;
    case 'boom': noise(t, 0.5, 0.6, o, 100); tone(80, t, 0.4, 'sawtooth', 0.25, o, 0.4); break;
    case 'slash': noise(t, 0.1, 0.3, o, 4000); tone(1400, t, 0.08, 'sawtooth', 0.08, o, 0.3); break;
    case 'stamp': tone(140, t, 0.08, 'square', 0.2, o); [659, 784, 1047, 1319].forEach((f, i) => tone(f, t + 0.12 + i * 0.09, 0.16, 'square', 0.12, o)); break;
    case 'coin': tone(988, t, 0.05, 'square', 0.1, o); tone(1319, t + 0.05, 0.14, 'square', 0.1, o); break;
  }
}

// ------------------------------------------------------------------ music

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(tok: string): number {
  // e.g. C4, F#5, Bb3
  const m = /^([A-G])([#b]?)(\d)$/.exec(tok);
  if (!m) return 0;
  let n = NOTE[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  n += (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}

interface Tune {
  bpm: number;
  /** tokens: "C4:2" = note for 2 sixteenths, "-:4" = rest, "x:2" = drum; default length 2 */
  lead: string;
  harm?: string;
  bass: string;
  drum?: string;
}

// Each line below is one bar of sixteen sixteenth-notes.
const TUNES: Record<string, Tune> = {
  title: {
    bpm: 112,
    lead: 'E5:4 G5:4 C6:4 G5:4 | A5:4 C6:4 F5:4 A5:4 | G5:4 B5:4 D6:4 B5:4 | C6:6 G5:2 E5:4 G5:4 | E5:4 G5:4 C6:4 E6:4 | D6:4 C6:4 A5:4 F5:4 | G5:6 A5:2 B5:4 D6:4 | C6:12 -:4',
    harm: 'C5:8 E5:8 | C5:8 F5:8 | D5:8 G5:8 | E5:8 C5:8 | C5:8 E5:8 | F5:8 C5:8 | D5:8 G5:8 | E5:16',
    bass: 'C3:4 G3:4 C3:4 G3:4 | F3:4 C3:4 F3:4 C3:4 | G3:4 D3:4 G3:4 D3:4 | C3:4 G3:4 C3:4 G3:4 | C3:4 G3:4 C3:4 G3:4 | F3:4 C3:4 F3:4 C3:4 | G3:4 D3:4 G3:4 D3:4 | C3:4 G3:4 C3:8',
    drum: 'x:4 -:4 x:4 -:4',
  },
  town: {
    bpm: 96,
    lead: 'G5:4 E5:2 G5:2 A5:4 G5:4 | F5:4 D5:2 F5:2 G5:4 F5:4 | E5:4 C5:2 E5:2 G5:4 C6:4 | B5:6 A5:2 G5:8 | G5:4 E5:2 G5:2 A5:4 C6:4 | D6:4 C6:2 A5:2 F5:4 A5:4 | G5:4 E5:4 D5:4 B4:4 | C5:12 -:4',
    harm: 'E5:8 E5:8 | D5:8 D5:8 | C5:8 E5:8 | D5:8 B4:8 | E5:8 E5:8 | F5:8 C5:8 | B4:8 G4:8 | E5:16',
    bass: 'C3:4 E3:4 G3:4 E3:4 | D3:4 F3:4 A3:4 F3:4 | C3:4 E3:4 G3:4 E3:4 | G2:4 B2:4 D3:4 B2:4 | C3:4 E3:4 G3:4 E3:4 | F3:4 A3:4 C4:4 A3:4 | G2:4 B2:4 D3:4 B2:4 | C3:4 G3:4 C3:8',
  },
  route: {
    bpm: 128,
    lead: 'C5:2 E5:2 G5:4 E5:2 G5:2 C6:4 | B5:2 G5:2 D5:4 G5:2 B5:2 D6:4 | A5:2 F5:2 C5:4 F5:2 A5:2 C6:4 | G5:6 E5:2 G5:8 | C5:2 E5:2 G5:4 E5:2 G5:2 C6:4 | D6:2 B5:2 G5:4 B5:2 D6:2 G6:4 | F6:4 E6:4 D6:4 B5:4 | C6:12 -:4',
    harm: 'E5:16 | D5:16 | C5:16 | E5:16 | E5:16 | G5:16 | A5:8 G5:8 | E5:16',
    bass: 'C3:2 C3:2 G3:2 C3:2 C3:2 C3:2 G3:2 C3:2 | G2:2 G2:2 D3:2 G2:2 G2:2 G2:2 D3:2 G2:2 | F2:2 F2:2 C3:2 F2:2 F2:2 F2:2 C3:2 F2:2 | C3:2 C3:2 G3:2 C3:2 C3:2 C3:2 G3:2 C3:2 | C3:2 C3:2 G3:2 C3:2 C3:2 C3:2 G3:2 C3:2 | G2:2 G2:2 D3:2 G2:2 G2:2 G2:2 D3:2 G2:2 | F2:4 C3:4 G2:4 D3:4 | C3:4 G3:4 C3:8',
    drum: 'x:2 -:2 x:2 x:2',
  },
  cave: {
    bpm: 84,
    lead: 'A4:6 C5:2 E5:8 | D5:6 F5:2 A5:8 | G5:4 E5:4 C5:4 E5:4 | E5:12 -:4 | A4:6 C5:2 E5:8 | F5:6 A5:2 C6:8 | B5:4 G#5:4 E5:4 B4:4 | A4:12 -:4',
    bass: 'A2:8 E3:8 | D3:8 A3:8 | C3:8 G3:8 | E3:8 B2:8 | A2:8 E3:8 | F2:8 C3:8 | E2:8 B2:8 | A2:16',
  },
  battle: {
    bpm: 148,
    lead: 'A5:2 A5:2 C6:2 A5:2 E6:4 D6:2 C6:2 | B5:2 B5:2 D6:2 B5:2 G6:4 F6:2 E6:2 | C6:2 E6:2 A6:4 G6:2 E6:2 C6:4 | D6:4 E6:4 B5:8 | A5:2 A5:2 C6:2 A5:2 E6:4 D6:2 C6:2 | F6:2 E6:2 D6:2 C6:2 B5:4 D6:4 | E6:2 D6:2 C6:2 B5:2 A5:4 G#5:4 | A5:12 -:4',
    harm: 'E5:16 | G5:16 | E5:16 | G#5:16 | E5:16 | F5:8 D5:8 | E5:8 E5:8 | E5:16',
    bass: 'A2:2 A2:2 E3:2 A2:2 A2:2 A2:2 E3:2 A2:2 | G2:2 G2:2 D3:2 G2:2 G2:2 G2:2 D3:2 G2:2 | F2:2 F2:2 C3:2 F2:2 F2:2 F2:2 C3:2 F2:2 | E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 | A2:2 A2:2 E3:2 A2:2 A2:2 A2:2 E3:2 A2:2 | D3:2 D3:2 A2:2 D3:2 G2:2 G2:2 D3:2 G2:2 | E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 | A2:4 E3:4 A2:8',
    drum: 'x:2 x:2 x:2 -:2',
  },
  tamer: {
    bpm: 156,
    lead: 'D5:2 F5:2 A5:2 D6:2 C6:4 A5:4 | Bb5:2 A5:2 G5:2 F5:2 E5:4 G5:4 | F5:2 A5:2 D6:2 F6:2 E6:4 C6:4 | D6:6 C6:2 A5:8 | D5:2 F5:2 A5:2 D6:2 C6:4 A5:4 | G5:2 Bb5:2 D6:2 G6:2 F6:4 D6:4 | E6:2 D6:2 C#6:2 A5:2 E6:4 C#6:4 | D6:12 -:4',
    harm: 'A4:16 | G4:16 | A4:16 | A4:16 | A4:16 | Bb4:16 | A4:16 | A4:16',
    bass: 'D3:2 D3:2 A3:2 D3:2 D3:2 D3:2 A3:2 D3:2 | G2:2 G2:2 D3:2 G2:2 C3:2 C3:2 G3:2 C3:2 | D3:2 D3:2 A3:2 D3:2 A2:2 A2:2 E3:2 A2:2 | D3:2 D3:2 A3:2 D3:2 D3:2 D3:2 A3:2 D3:2 | D3:2 D3:2 A3:2 D3:2 D3:2 D3:2 A3:2 D3:2 | G2:2 G2:2 D3:2 G2:2 G2:2 G2:2 D3:2 G2:2 | A2:2 A2:2 E3:2 A2:2 A2:2 A2:2 E3:2 A2:2 | D3:4 A3:4 D3:8',
    drum: 'x:2 x:2 x:1 x:1 x:2',
  },
  // Nuzlocke: a small funeral at the Play Pen (src/scenes/funeral.ts). Slow, A minor, resolving gently.
  funeral: {
    bpm: 58,
    lead: 'A4:6 C5:2 E5:4 D5:4 | C5:6 B4:2 A4:8 | F4:6 A4:2 C5:4 B4:4 | A4:4 G#4:4 A4:8 | E5:6 D5:2 C5:4 E5:4 | D5:6 C5:2 B4:8 | C5:4 B4:4 A4:4 E4:4 | A4:16',
    bass: 'A2:16 | F2:16 | D2:16 | E2:16 | A2:16 | G2:16 | F2:8 E2:8 | A2:16',
  },
  care: {
    bpm: 104,
    lead: 'C6:4 G5:4 E5:4 G5:4 | A5:4 F5:4 C5:4 F5:4 | B5:4 G5:4 D5:4 G5:4 | C6:8 -:8',
    bass: 'C3:8 G3:8 | F3:8 C3:8 | G3:8 D3:8 | C3:8 G3:8',
  },
  victory: {
    bpm: 132,
    lead: 'C5:2 E5:2 G5:2 C6:2 E6:4 C6:4 | D6:2 B5:2 G5:2 B5:2 D6:8 | E6:2 C6:2 A5:2 C6:2 F6:4 E6:4 | D6:4 B5:4 C6:8',
    harm: 'E5:16 | G5:16 | A5:16 | G5:8 E5:8',
    bass: 'C3:4 G3:4 C3:4 G3:4 | G2:4 D3:4 G2:4 D3:4 | F2:4 C3:4 F2:4 C3:4 | G2:4 D3:4 C3:8',
    drum: 'x:4 x:4 x:4 x:4',
  },
  synergy: {
    bpm: 118,
    lead: 'E5:2 -:2 E5:2 G5:2 Bb5:4 A5:4 | E5:2 -:2 E5:2 G5:2 Bb5:2 A5:2 G5:4 | D5:2 -:2 D5:2 F5:2 Ab5:4 G5:4 | E5:4 G5:4 E5:8',
    bass: 'E2:4 E2:4 E3:4 E2:4 | E2:4 E2:4 E3:4 E2:4 | D2:4 D2:4 D3:4 D2:4 | E2:4 B2:4 E2:8',
    drum: 'x:4 -:2 x:2',
  },
  league: {
    bpm: 138,
    lead: 'E5:4 B5:4 E6:4 D#6:2 B5:2 | C#6:4 A5:4 E5:4 A5:4 | B5:4 G#5:4 E5:4 G#5:4 | B5:8 F#5:8 | E5:4 B5:4 E6:4 F#6:2 G#6:2 | A6:4 G#6:4 E6:4 C#6:4 | B5:4 D#6:4 F#6:4 B6:4 | E6:12 -:4',
    harm: 'G#5:16 | E5:16 | E5:16 | D#5:16 | G#5:16 | C#6:16 | F#5:16 | G#5:16',
    bass: 'E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 | A2:2 A2:2 E3:2 A2:2 A2:2 A2:2 E3:2 A2:2 | E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 | B2:2 B2:2 F#3:2 B2:2 B2:2 B2:2 F#3:2 B2:2 | E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 | A2:2 A2:2 E3:2 A2:2 A2:2 A2:2 E3:2 A2:2 | B2:2 B2:2 F#3:2 B2:2 B2:2 B2:2 F#3:2 B2:2 | E2:4 B2:4 E2:8',
    drum: 'x:2 x:2 x:2 x:1 x:1',
  },
};

export type TuneId = keyof typeof TUNES | 'none';

interface Voice {
  notes: { f: number; len: number }[];
  i: number;
  /** time of the next note */
  t: number;
}

let wanted: string | null = null;
let playing: string | null = null;
let voices: { lead: Voice; harm: Voice | null; bass: Voice; drum: Voice | null } | null = null;
let timer = 0;

function parse(src: string): { f: number; len: number }[] {
  const out: { f: number; len: number }[] = [];
  for (const tok of src.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)) {
    const [n, l] = tok.split(':');
    out.push({ f: n === '-' ? 0 : n === 'x' ? -1 : freq(n!), len: Number(l ?? 2) });
  }
  return out;
}

function startTune(id: string): void {
  stopTune();
  const t = TUNES[id];
  if (!t || !ac || !musGain) return;
  playing = id;
  const start = ac.currentTime + 0.08;
  const v = (src?: string): Voice | null => (src ? { notes: parse(src), i: 0, t: start } : null);
  voices = { lead: v(t.lead)!, harm: v(t.harm), bass: v(t.bass)!, drum: v(t.drum) };
  const step = 60 / t.bpm / 4;
  const pump = (): void => {
    if (!ac || !musGain || !voices || playing !== id) return;
    const horizon = ac.currentTime + 0.35;
    const run = (vc: Voice | null, type: OscillatorType, gain: number): void => {
      if (!vc || !vc.notes.length) return;
      while (vc.t < horizon) {
        const n = vc.notes[vc.i % vc.notes.length]!;
        const dur = n.len * step;
        if (n.f > 0) tone(n.f, vc.t, dur * 0.92, type, gain, musGain!);
        else if (n.f < 0) noise(vc.t, 0.05, 0.22, musGain!, 5000);
        vc.t += dur;
        vc.i++;
      }
    };
    run(voices.lead, 'square', 0.16);
    run(voices.harm, 'square', 0.07);
    run(voices.bass, 'triangle', 0.3);
    run(voices.drum, 'square', 0);
  };
  pump();
  timer = window.setInterval(pump, 120);
}

function stopTune(): void {
  if (timer) window.clearInterval(timer);
  timer = 0;
  playing = null;
  voices = null;
}

/** switch the background music (does nothing if that tune is already playing) */
export function music(id: TuneId): void {
  if (id === 'none') {
    wanted = null;
    stopTune();
    return;
  }
  if (wanted === id && playing === id) return;
  wanted = id;
  if (ac && vol.music > 0) startTune(id);
}

export function currentTune(): string | null {
  return wanted;
}

/** pause for a hidden tab, resume after */
export function pauseAudio(hidden: boolean): void {
  if (!ac) return;
  if (hidden) void ac.suspend();
  else void ac.resume();
}
