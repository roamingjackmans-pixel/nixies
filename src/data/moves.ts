// Every move in the game. A move is data: the battle engine (game/battle.ts) reads these fields and never looks at
// a move's id. `describe()` writes the rules text from the same fields, so text and behaviour cannot drift apart.
import type { Counter, Fx, Move, StageStat, StyleId, Who } from '../game/types';
import { STAT_NAMES, STAT_SHORT } from '../game/types';

type Extra = Partial<Omit<Move, 'id' | 'name' | 'style' | 'cat' | 'tier' | 'pow' | 'hits'>>;
const list: Move[] = [];
type Sty = StyleId | 'any';
const P = (id: string, name: string, style: Sty, tier: Move['tier'], pow: number, hits = 1, x: Extra = {}): void => void list.push({ id, name, style, cat: 'phys', tier, pow, hits, ...x });
const S = (id: string, name: string, style: Sty, tier: Move['tier'], pow: number, hits = 1, x: Extra = {}): void => void list.push({ id, name, style, cat: 'spec', tier, pow, hits, ...x });
const U = (id: string, name: string, style: Sty, tier: Move['tier'], fx: Fx[], x: Extra = {}): void => void list.push({ id, name, style, cat: 'util', tier, fx, ...x });

// effect shorthands
const up = (stat: StageStat, n = 1, turns?: number): Fx => ({ k: 'stage', who: 'self', stat, n, ...(turns ? { turns } : {}) });
const down = (stat: StageStat, n = 1, turns?: number): Fx => ({ k: 'stage', who: 'foe', stat, n: -n, ...(turns ? { turns } : {}) });
const con = (n: number, turns?: number, who: Who = 'self'): Fx => ({ k: 'con', who, n, ...(turns ? { turns } : {}) });
const add = (c: Counter, n: number, who: Who = 'self'): Fx => ({ k: 'add', who, c, n });
const poison = (n: number): Fx => add('poison', n, 'foe');
const guard = (pct: number, of: 'def' | 'spd' | 'hp' = 'def'): Fx => ({ k: 'guard', pct, of });
const heal = (pct: number): Fx => ({ k: 'heal', pct });
const thorns = (pct: number, turns?: number): Fx => ({ k: 'thorns', pct, ...(turns ? { turns } : {}) });
/** accuracy: aim(n) raises your own, blind(n) lowers the foe's, dizzy(n) lowers your own. Nothing raises the foe's. */
const aim = (n = 1, turns?: number): Fx => ({ k: 'acc', who: 'self', n, ...(turns ? { turns } : {}) });
const blind = (n = 1, turns?: number): Fx => ({ k: 'acc', who: 'foe', n: -n, ...(turns ? { turns } : {}) });
const dizzy = (n = 1, turns?: number): Fx => ({ k: 'acc', who: 'self', n: -n, ...(turns ? { turns } : {}) });

// ------------------------------------------------------------------ anyone can learn these
P('bonk', 'Bonk', 'any', 1, 140);
P('patpat', 'Pat Pat', 'any', 1, 95, 2);
S('glint', 'Glint', 'any', 1, 140);
U('brace', 'Brace', 'any', 1, [guard(240)], { prio: 1 });
U('peptalk', 'Pep Talk', 'any', 1, [up('atk'), up('spa')]);
U('catnap', 'Cat Nap', 'any', 1, [heal(18)]);
U('stinkeye', 'Stink Eye', 'any', 1, [down('atk'), down('spa')]);
P('scamper', 'Scamper', 'any', 1, 100, 1, { prio: 1 });
P('nogginknock', 'Noggin Knock', 'any', 2, 210, 1, { recoil: 15 });
S('shimmerbeam', 'Shimmer Beam', 'any', 2, 195);
P('bigbonk', 'Big Bonk', 'any', 2, 190);
U('shakeitoff', 'Shake It Off', 'any', 2, [{ k: 'cleanse' }, heal(10)]);
U('deepbreath', 'Deep Breath', 'any', 2, [up('def'), up('spd')]);
P('rumble', 'Rough and Tumble', 'any', 3, 240);
S('dazzle', 'Dazzle', 'any', 3, 240);
U('secondwind', 'Second Wind', 'any', 3, [heal(35)], { exhaust: true });
P('showstopper', 'Showstopper', 'any', 4, 290);
S('lightshow', 'Light Show', 'any', 4, 290);

// ------------------------------------------------------------------ Flurry: many hits, Momentum
P('pitterpat', 'Pitter Patter', 'flurry', 1, 76, 3);
P('nibbles', 'Nibble Nibble', 'flurry', 1, 74, 2, { onHit: [add('mom', 1)] });
U('getgoing', 'Get Going', 'flurry', 1, [add('mom', 3), up('spe')]);
P('slaphappy', 'Slap Happy', 'flurry', 2, 57, 4);
P('scratchfest', 'Scratch Fest', 'flurry', 2, 53, 4, { onHit: [add('mom', 1)] });
P('onetwothree', 'One Two Three', 'flurry', 2, 87, 3);
P('snowball', 'Snowball', 'flurry', 2, 63, 2, { growHits: true });
U('extrahelping', 'Extra Helping', 'flurry', 2, [add('extra', 2)], { quick: true });
P('pecksalot', 'Pecks-a-Lot', 'flurry', 3, 83, 3, { prio: 1 });
P('drumroll', 'Drum Roll', 'flurry', 3, 68, 6);
U('rhythm', 'Find the Rhythm', 'flurry', 3, [add('mom', 5), { k: 'draw', n: 1 }]);
P('zoomies', 'Zoomies', 'flurry', 3, 68, 5, { onHit: [add('mom', 1)], fx: [{ k: 'stage', who: 'self', stat: 'def', n: -1 }] });
P('tickles', 'Thousand Tickles', 'flurry', 4, 42, 9);
P('grandfinale', 'Grand Finale', 'flurry', 4, 122, 3, { scale: { per: 'mom', pct: 5, max: 100 } });
P('stampede', 'Tiny Stampede', 'flurry', 4, 79, 5, { onHit: [add('mom', 1)] });

// ------------------------------------------------------------------ Slugger: one enormous hit
P('wallop', 'Wallop', 'slugger', 1, 196);
U('windup', 'Wind Up', 'slugger', 1, [add('charge', 100)]);
P('cheapshot', 'Cheap Shot', 'slugger', 1, 112, 1, { prio: 1 });
P('haymaker', 'Haymaker', 'slugger', 2, 270, 1, { prio: -1 });
U('flex', 'Flex', 'slugger', 2, [up('atk', 2)]);
P('bodycheck', 'Body Check', 'slugger', 2, 253, 1, { recoil: 20 });
P('canopener', 'Can Opener', 'slugger', 2, 212, 1, { pierce: 0.5 });
P('suplex', 'Suplex', 'slugger', 3, 215, 1, { fx: [down('spe')] });
U('holdthat', 'Hold That Thought', 'slugger', 3, [add('charge', 150), guard(180)], { prio: 1 });
P('closingtime', 'Closing Time', 'slugger', 3, 165, 1, { scale: { per: 'foeLowHp', pct: 100 } });
P('truegrit', 'True Grit', 'slugger', 3, 200, 1, { pierce: 1 });
P('anvildrop', 'Anvil Drop', 'slugger', 4, 365, 1, { prio: -1 });
P('piledriver', 'Piledriver', 'slugger', 4, 300, 1, { recoil: 15 });
P('thebigone', 'The Big One', 'slugger', 4, 470, 1, { exhaust: true });

// ------------------------------------------------------------------ Bulwark: Defense, Guard, Constitution
U('hunker', 'Hunker Down', 'bulwark', 1, [guard(330)], { prio: 1 });
U('standfirm', 'Stand Firm', 'bulwark', 1, [con(1)]);
P('shieldbash', 'Shield Bash', 'bulwark', 1, 281, 1, { stat: 'def' });
U('thickskin', 'Thick Skin', 'bulwark', 2, [up('def', 2)]);
U('brickwall', 'Brick Wall', 'bulwark', 2, [con(3, 1), guard(220)], { prio: 1 });
P('bellyflop', 'Belly Flop', 'bulwark', 2, 352, 1, { stat: 'def' });
U('waititout', 'Wait It Out', 'bulwark', 2, [heal(15), up('def')]);
U('mirrorpolish', 'Mirror Polish', 'bulwark', 2, [up('spd', 2)]);
P('landslide', 'Landslide', 'bulwark', 3, 136, 3, { stat: 'def' });
U('fortify', 'Fortify', 'bulwark', 3, [up('def'), up('spd'), con(1)]);
U('immovable', 'Immovable', 'bulwark', 3, [con(2), { k: 'stage', who: 'self', stat: 'spe', n: -1 }]);
U('bunker', 'Bunker', 'bulwark', 3, [guard(700)], { prio: 1, exhaust: true });
P('sitonit', 'Sit On It', 'bulwark', 4, 600, 1, { stat: 'def', prio: -1 });
P('doorslam', 'Door Slam', 'bulwark', 4, 380, 1, { stat: 'def', fx: [guard(180)] });

// ------------------------------------------------------------------ Mystic: special attacks, Mana
S('glimmer', 'Glimmer', 'mystic', 1, 159);
U('hum', 'Hum', 'mystic', 1, [add('mana', 3), up('spd')]);
S('manabolt', 'Mana Bolt', 'mystic', 1, 112, 1, { fx: [add('mana', 1)] });
S('bigidea', 'Big Idea', 'mystic', 2, 125, 1, { scale: { per: 'mana', pct: 45 }, spend: 'mana' });
U('deepthought', 'Deep Thought', 'mystic', 2, [up('spa', 2)]);
S('starfall', 'Starfall', 'mystic', 2, 77, 3);
U('ward', 'Ward', 'mystic', 2, [guard(330, 'spd')], { prio: 1 });
S('braindrain', 'Brain Drain', 'mystic', 2, 204, 1, { fx: [down('spd')] });
S('mindspike', 'Mind Spike', 'mystic', 3, 185, 1, { pierce: 0.5 });
U('overthink', 'Overthink', 'mystic', 3, [add('mana', 4), { k: 'stage', who: 'self', stat: 'def', n: -1 }]);
S('nova', 'Nova', 'mystic', 3, 175, 1, { scale: { per: 'mana', pct: 50 }, spend: 'mana' });
S('prismray', 'Prism Ray', 'mystic', 3, 224);
S('moonbeam', 'Moonbeam', 'mystic', 4, 215, 1, { fx: [add('mana', 2)] });
S('supernova', 'Supernova', 'mystic', 4, 245, 1, { scale: { per: 'mana', pct: 50 }, spend: 'mana', exhaust: true });

// ------------------------------------------------------------------ Venom: Poison
P('sting', 'Sting', 'venom', 1, 166, 1, { fx: [poison(4)] });
S('spittake', 'Spit Take', 'venom', 1, 174, 1, { fx: [poison(4)] });
U('sneeze', 'Sneeze', 'venom', 1, [poison(6)]);
P('biteybite', 'Bitey Bite', 'venom', 2, 103, 2, { onHit: [poison(1)] });
U('fester', 'Fester', 'venom', 2, [{ k: 'fester', mult: 2, max: 8 }]);
S('aftertaste', 'Aftertaste', 'venom', 2, 197, 1, { scale: { per: 'foePoison', pct: 15, max: 150 } });
P('numbinglick', 'Numbing Lick', 'venom', 2, 163, 1, { fx: [poison(2), down('spe')] });
U('miasma', 'Miasma', 'venom', 3, [poison(5), down('spd')]);
P('needlerain', 'Needle Rain', 'venom', 3, 57, 5, { onHit: [poison(1)] });
U('popit', 'Pop It', 'venom', 3, [{ k: 'burst', n: 3 }]);
S('goopwave', 'Goop Wave', 'venom', 3, 214, 1, { fx: [poison(3)] });
U('slowburn', 'Slow Burn', 'venom', 3, [poison(7)], { prio: -1 });
S('plagueparty', 'Plague Party', 'venom', 4, 142, 1, { fx: [poison(8)], exhaust: true });
P('lastbite', 'Last Bite', 'venom', 4, 220, 1, { scale: { per: 'foePoison', pct: 12, max: 180 }, fx: [poison(2)] });

// ------------------------------------------------------------------ Spiker: Thorns
U('bristle', 'Bristle', 'spiker', 1, [thorns(60)]);
P('prickle', 'Prickle', 'spiker', 1, 153, 1, { fx: [thorns(25)] });
U('quillup', 'Quill Up', 'spiker', 1, [guard(240), thorns(30)], { prio: 1 });
P('barbedhug', 'Barbed Hug', 'spiker', 2, 658, 1, { stat: 'thorns' });
P('rightback', 'Right Back At You', 'spiker', 2, 167, 1, { prio: -1, scale: { per: 'took', pct: 150 } });
U('cactusstance', 'Cactus Stance', 'spiker', 2, [thorns(60), up('def')]);
P('pincushion', 'Pin Cushion', 'spiker', 2, 93, 3, { fx: [thorns(25)] });
U('spite', 'Spite', 'spiker', 3, [thorns(150, 1), guard(180)], { prio: 1 });
P('urchinroll', 'Urchin Roll', 'spiker', 3, 367, 1, { stat: 'def', fx: [thorns(30)] });
U('donttouch', "Don't Touch Me", 'spiker', 3, [thorns(55), con(1)]);
P('splinter', 'Splinter', 'spiker', 3, 223, 1, { fx: [poison(3)] });
U('hugofdoom', 'Hug of Doom', 'spiker', 4, [thorns(180)], { exhaust: true });
P('brambleslam', 'Bramble Slam', 'spiker', 4, 1354, 1, { stat: 'thorns' });
P('needleburst', 'Needle Burst', 'spiker', 4, 352, 3, { stat: 'thorns' });

// ------------------------------------------------------------------ Nurturer: healing and draining
U('snuggle', 'Snuggle', 'nurturer', 1, [heal(30)]);
U('lullaby', 'Lullaby', 'nurturer', 1, [down('atk'), down('spa'), heal(10)]);
S('smooch', 'Smooch', 'nurturer', 1, 185, 1, { drain: 50 });
P('clingyhug', 'Clingy Hug', 'nurturer', 2, 205, 1, { drain: 50 });
U('freshlinens', 'Fresh Linens', 'nurturer', 2, [{ k: 'cleanse' }, heal(18)]);
U('cozyblanket', 'Cozy Blanket', 'nurturer', 2, [add('regen', 4)]);
U('therethere', 'There There', 'nurturer', 2, [heal(24), up('def'), up('spd')]);
U('grouphug', 'Group Hug', 'nurturer', 3, [heal(20), { k: 'healBench', pct: 12 }]);
S('bloom', 'Bloom', 'nurturer', 3, 225, 1, { drain: 40 });
P('toughlove', 'Tough Love', 'nurturer', 3, 225, 1, { fx: [heal(14)] });
U('teatime', 'Tea Time', 'nurturer', 3, [heal(48)], { prio: -1 });
P('heartfeltslam', 'Heartfelt Slam', 'nurturer', 3, 28, 1, { stat: 'hp' });
U('potluck', 'Potluck', 'nurturer', 4, [heal(15), { k: 'healBench', pct: 15 }, { k: 'draw', n: 1 }]);
U('goodnight', "Good Night's Sleep", 'nurturer', 4, [heal(65), { k: 'cleanse' }], { exhaust: true });
S('bearhug', 'Bear Hug', 'nurturer', 4, 293, 1, { drain: 45 });

// ------------------------------------------------------------------ Berserker: pay HP, hit harder when hurt
P('tantrum', 'Tantrum', 'berserker', 1, 148, 1, { scale: { per: 'missingHp', pct: 1, max: 100 } });
U('seered', 'See Red', 'berserker', 1, [up('atk', 2), { k: 'stage', who: 'self', stat: 'def', n: -1 }]);
P('faceplant', 'Faceplant', 'berserker', 1, 200, 1, { recoil: 30 });
P('allin', 'All In', 'berserker', 2, 205, 1, { cost: 12 });
U('adrenaline', 'Adrenaline', 'berserker', 2, [up('spe'), add('charge', 30)], { cost: 10, quick: true });
P('thrashabout', 'Thrash About', 'berserker', 2, 80, 3, { recoil: 15 });
P('lastgasp', 'Last Gasp', 'berserker', 2, 115, 1, { scale: { per: 'missingHp', pct: 2, max: 200 } });
U('nottoday', 'Not Today', 'berserker', 3, [add('endure', 1), up('atk')], { prio: 1 });
U('goferal', 'Go Feral', 'berserker', 3, [up('atk', 3)], { cost: 25 });
P('soreloser', 'Sore Loser', 'berserker', 3, 242, 1, { drain: 40 });
S('primalscream', 'Primal Scream', 'berserker', 3, 231, 1, { cost: 10, fx: [down('def')] });
P('blindfury', 'Blind Fury', 'berserker', 4, 290, 1, { fx: [{ k: 'stage', who: 'self', stat: 'def', n: -1 }, { k: 'stage', who: 'self', stat: 'spd', n: -1 }] });
P('meltdown', 'Meltdown', 'berserker', 4, 440, 1, { cost: 35, exhaust: true });
P('rampage', 'Rampage', 'berserker', 4, 93, 4, { recoil: 20, scale: { per: 'missingHp', pct: 1, max: 100 } });

// ------------------------------------------------------------------ Trickster: Quick moves, draws, Dodge, speed
P('quickjab', 'Quick Jab', 'trickster', 1, 62, 1, { quick: true, pierce: 1 });
U('shufflestep', 'Shuffle Step', 'trickster', 1, [up('spe', 1, 2), { k: 'draw', n: 1 }], { quick: true });
U('duck', 'Duck!', 'trickster', 1, [add('dodge', 1)], { prio: 1 });
S('zipzap', 'Zip Zap', 'trickster', 2, 70, 1, { quick: true, pierce: 1 });
P('blur', 'Blur', 'trickster', 2, 109, 1, { stat: 'spe' });
P('yoink', 'Yoink', 'trickster', 2, 205, 1, { fx: [{ k: 'steal' }] });
P('tagyoureit', "Tag, You're It", 'trickster', 2, 200, 1, { fx: [{ k: 'swapOut' }] });
U('sleightofpaw', 'Sleight of Paw', 'trickster', 3, [{ k: 'draw', n: 2 }], { quick: true });
U('doubletime', 'Double Time', 'trickster', 2, [up('spe', 2)]);
P('ambush', 'Ambush', 'trickster', 3, 170, 1, { scale: { per: 'first', pct: 80 } });
P('lapthem', 'Lap Them', 'trickster', 3, 79, 3, { stat: 'spe' });
U('aceup', 'Ace Up the Sleeve', 'trickster', 3, [add('charge', 40)], { quick: true });
U('decoy', 'Decoy', 'trickster', 3, [add('dodge', 1), up('spe')], { prio: 1, exhaust: true });
P('madeyoulook', 'Made You Look', 'trickster', 4, 90, 1, { prio: 2, fx: [add('stun', 1, 'foe')], exhaust: true });
U('smokebomb', 'Smoke Bomb', 'trickster', 4, [add('dodge', 2), { k: 'draw', n: 1 }], { prio: 1, exhaust: true });
P('blink', 'Blink Strike', 'trickster', 4, 258, 1, { stat: 'spe' });

// ------------------------------------------------------------------ Saboteur: makes everything worse for the foe
P('trip', 'Trip', 'saboteur', 1, 165, 1, { fx: [con(-1, 3, 'foe')] });
U('heckle', 'Heckle', 'saboteur', 1, [down('atk', 2), down('spa')]);
P('rust', 'Rust', 'saboteur', 1, 193, 1, { fx: [down('atk')] });
S('unravel', 'Unravel', 'saboteur', 1, 188, 1, { fx: [down('spa')] });
P('nitpick', 'Nitpick', 'saboteur', 2, 99, 3);
U('wardrobe', 'Wardrobe Malfunction', 'saboteur', 2, [add('expose', 4, 'foe')]);
U('wetblanket', 'Wet Blanket', 'saboteur', 2, [down('atk'), down('spa'), down('spe')]);
U('loosenscrews', 'Loosen Screws', 'saboteur', 2, [con(-1, undefined, 'foe'), add('expose', 2, 'foe')]);
U('gaslight', 'Gaslight', 'saboteur', 2, [down('spa', 2), down('spe')]);
U('confiscate', 'Confiscate', 'saboteur', 3, [{ k: 'strip' }]);
U('paperjam', 'Paper Jam', 'saboteur', 3, [add('jam', 1, 'foe'), down('spe')]);
P('kneecap', 'Kneecap', 'saboteur', 3, 261, 1, { fx: [con(-2, 2, 'foe')] });
P('pileon', 'Pile On', 'saboteur', 2, 207, 1, { scale: { per: 'foeDebuffs', pct: 30, max: 240 } });
S('jinx', 'Jinx', 'saboteur', 2, 232, 1, { scale: { per: 'foeDebuffs', pct: 30, max: 240 } });
U('burstbubble', 'Burst Bubble', 'saboteur', 3, [{ k: 'pop' }, add('expose', 1, 'foe')], { quick: true });
P('demolition', 'Demolition', 'saboteur', 4, 275, 1, { fx: [add('expose', 2, 'foe'), con(-1, 3, 'foe')] });
S('audit', 'Audit', 'saboteur', 4, 275, 1, { fx: [down('spa'), add('expose', 2, 'foe')] });

// ------------------------------------------------------------------ signature moves (starters and legendaries)
P('confetticannon', 'Confetti Cannon', 'flurry', 4, 59, 7, { onHit: [add('mom', 1)] });
P('fortressfall', 'Fortress Fall', 'bulwark', 4, 540, 1, { stat: 'def', fx: [con(1)] });
S('grandtheory', 'Grand Theory', 'mystic', 4, 240, 1, { scale: { per: 'mana', pct: 40 }, spend: 'mana', fx: [up('spa')] });
S('dreameater', 'Sweet Dreams', 'nurturer', 4, 260, 1, { drain: 50, fx: [down('spa')] });
P('worldender', 'Bedtime', 'slugger', 4, 400, 1, { pierce: 0.3 });
S('entropy', 'Entropy', 'saboteur', 4, 200, 1, { fx: [down('def'), down('spd'), down('atk'), down('spa')] });
P('timeskip', 'Time Skip', 'trickster', 4, 115, 1, { quick: true, stat: 'spe' });
S('lastcall', 'Last Call', 'venom', 4, 180, 1, { fx: [poison(6), { k: 'burst', n: 1 }] });

export const MOVES: Record<string, Move> = {};
for (const m of list) {
  if (MOVES[m.id]) throw new Error(`duplicate move ${m.id}`);
  MOVES[m.id] = m;
}
export const MOVE_LIST = list;

export function move(id: string): Move {
  const m = MOVES[id];
  if (!m) throw new Error(`no move ${id}`);
  return m;
}

// ------------------------------------------------------------------ rules text

const COUNTER_NAME: Record<Counter, string> = {
  poison: 'Poison', mom: 'Momentum', mana: 'Mana', thorns: 'Thorns', regen: 'Regen', charge: 'Charge', guard: 'Guard',
  dodge: 'Dodge', extra: 'extra hits', expose: 'Exposed', stun: 'Stun', endure: 'Endure', jam: 'Jam', focus: 'Focus',
  braced: 'Braced',
};

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];

/** "Raises Speed by one stage", "Lowers the foe's Defense by two stages": plain words for a stat change */
function stageText(who: 'self' | 'foe', stat: string, n: number, unit: 'stage' | ''): string {
  const k = Math.abs(n);
  const amount = unit ? `${NUMBER_WORDS[k] ?? k} stage${k === 1 ? '' : 's'}` : String(k);
  return `${n > 0 ? 'Raises' : 'Lowers'} ${who === 'foe' ? 'the foe\'s ' : ''}${stat} by ${amount}`;
}

function fxText(f: Fx): string {
  switch (f.k) {
    case 'stage': {
      const t = f.turns ? ` for ${f.turns} turn${f.turns > 1 ? 's' : ''}` : '';
      return `${stageText(f.who, STAT_NAMES[f.stat], f.n, 'stage')}${t}`;
    }
    case 'con': {
      const t = f.turns ? (f.turns === 1 ? ' this turn' : ` for ${f.turns} turns`) : '';
      return `${stageText(f.who, 'Constitution', f.n, '')}${t}`;
    }
    case 'acc': {
      const t = f.turns ? ` for ${f.turns} turn${f.turns > 1 ? 's' : ''}` : '';
      return `${stageText(f.who, 'Accuracy', f.n, 'stage')}${t}`;
    }
    case 'add':
      if (f.c === 'focus') return `Critical hits ${f.n * 10}% more likely`;
      if (f.c === 'braced') return `No critical hits on you for ${f.n} turn${f.n > 1 ? 's' : ''}`;
      if (f.c === 'charge') return `Next attack +${f.n}%`;
      if (f.c === 'extra') return `Next multi-hit move hits ${f.n} more times`;
      if (f.c === 'expose') return `Foe is Exposed (+40% damage) for ${f.n} turn${f.n > 1 ? 's' : ''}`;
      if (f.c === 'stun') return 'If you go first, the foe loses its move';
      if (f.c === 'endure') return 'Cannot drop below 1 HP this turn';
      if (f.c === 'jam') return 'Foe draws 1 fewer move next turn';
      if (f.c === 'regen') return `Heal 8% HP a turn for ${f.n} turns`;
      if (f.c === 'dodge') return `Dodge the next ${f.n > 1 ? `${f.n} hits` : 'hit'}`;
      if (f.c === 'poison') return `${f.n} Poison`;
      return `+${f.n} ${COUNTER_NAME[f.c]}`;
    case 'thorns':
      return `Thorns +${f.pct}% of DEF${f.turns ? ' this turn' : ''}`;
    case 'guard':
      return `Guard ${f.pct}% of ${f.of === 'hp' ? 'HP' : STAT_SHORT[f.of]}`;
    case 'heal':
      return `Heal ${f.pct}% HP`;
    case 'healBench':
      return `Heal benched allies ${f.pct}%`;
    case 'cleanse':
      return 'Clear your Poison and stat drops';
    case 'strip':
      return "Remove the foe's boosts, Guard, Thorns and Charge";
    case 'steal':
      return "Steal the foe's stat boosts";
    case 'draw':
      return `Draw ${f.n} more next turn`;
    case 'swapOut':
      return 'Then tag in a teammate';
    case 'selfDmg':
      return `Lose ${f.pct}% HP`;
    case 'fester':
      return `Multiply the foe's Poison by ${f.mult} (up to +${f.max})`;
    case 'burst':
      return `The foe's Poison goes off ${f.n > 1 ? `${f.n} times` : 'once'} right now`;
    case 'pop':
      return "Pop the foe's Guard and Dodge";
  }
}

/**
 * The effects in words, with stat changes that go together said once: "Raises Defense and Sp. Def by one stage"
 * rather than two sentences (the battle screen has two short lines for all of it).
 */
function fxTexts(fx: Fx[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < fx.length; i++) {
    const f = fx[i]!;
    if (f.k !== 'stage') {
      out.push(fxText(f));
      continue;
    }
    const stats = [STAT_NAMES[f.stat]];
    while (i + 1 < fx.length) {
      const g = fx[i + 1]!;
      if (g.k !== 'stage' || g.who !== f.who || g.n !== f.n || g.turns !== f.turns) break;
      stats.push(STAT_NAMES[g.stat]);
      i++;
    }
    const named = stats.length === 1 ? stats[0]! : `${stats.slice(0, -1).join(', ')} and ${stats[stats.length - 1]}`;
    const t = f.turns ? ` for ${f.turns} turn${f.turns > 1 ? 's' : ''}` : '';
    out.push(`${stageText(f.who, named, f.n, 'stage')}${t}`);
  }
  return out;
}

const SCALE_TEXT: Record<string, (pct: number) => string> = {
  mom: (p) => `+${p}% per Momentum`,
  mana: (p) => `Spends all Mana: +${p}% each`,
  thorns: (p) => `+${p}% per Thorns`,
  foePoison: (p) => `+${p}% per Poison on the foe`,
  missingHp: (p) => `+${p}% per 1% HP you are missing`,
  foeDebuffs: (p) => `+${p}% per stat drop on the foe`,
  selfBuffs: (p) => `+${p}% per boost you have`,
  played: (p) => `+${p}% each time it is played`,
  took: (p) => `Adds ${p}% of the damage you took this turn`,
  foeLowHp: (p) => `+${p}% if the foe is under 30% HP`,
  first: (p) => `+${p}% if you move first`,
  last: (p) => `+${p}% if you move last`,
};


const described = new Map<Move, string>();
/** the rules text of a move, written from its fields */
export function describe(m: Move): string {
  let t = described.get(m);
  if (t === undefined) described.set(m, (t = describeNow(m)));
  return t;
}

function describeNow(m: Move): string {
  if (m.text) return m.text;
  const parts: string[] = [];
  if (m.cat !== 'util') {
    const stat = m.stat === 'def' ? 'DEF' : m.stat === 'spe' ? 'SPE' : m.stat === 'hp' ? 'max HP' : m.stat === 'thorns' ? 'Thorns' : m.cat === 'phys' ? 'ATK' : 'SPA';
    const kind = m.cat === 'phys' ? 'Physical' : 'Special';
    parts.push(`${kind}. ${m.pow}% of ${stat}${(m.hits ?? 1) > 1 ? `, ${m.hits} hits` : ''}`);
    if (m.sure) parts.push('Never misses');
    else if ((m.acc ?? 100) < 100) parts.push(`Lands ${m.acc}% of the time`);
    if (m.crit === 0) parts.push('Never a critical hit');
    else if (m.crit !== undefined && m.crit !== 5) parts.push(`Critical hit ${m.crit}% of the time`);
    if (m.growHits) parts.push('+1 hit each time it is played');
    if (m.pierce) parts.push(m.pierce >= 1 ? 'Ignores defense' : `Ignores ${Math.round(m.pierce * 100)}% of defense`);
    if (m.scale) parts.push(SCALE_TEXT[m.scale.per]!(m.scale.pct));
    if (m.onHit?.length) parts.push(`Each hit: ${fxTexts(m.onHit).join(', ')}`);
    if (m.drain) parts.push(`Heal ${m.drain}% of damage dealt`);
    if (m.recoil) parts.push(`Take ${m.recoil}% of it back`);
  }
  if (m.cat === 'util') {
    if (m.sure) parts.push('Never misses');
    else if ((m.acc ?? 100) < 100) parts.push(`Lands ${m.acc}% of the time`);
  }
  if (m.cost) parts.push(`Costs ${m.cost}% HP`);
  parts.push(...fxTexts(m.fx ?? []));
  if (m.prio) parts.push(m.prio > 0 ? 'Goes first' : 'Goes last');
  if (m.quick) parts.push('Quick: play one more move this turn');
  if (m.exhaust) parts.push('Once per battle');
  return `${parts.join('. ')}.`;
}

/** a few words for the face of a card */
export function shortLine(m: Move): string {
  if (m.cat !== 'util') return (m.hits ?? 1) > 1 ? `${m.pow}%×${m.hits}` : `${m.pow}%`;
  const f = m.fx?.[0];
  if (!f) return '';
  switch (f.k) {
    case 'stage': return `${f.who === 'foe' ? 'FOE ' : ''}${f.n > 0 ? '+' : ''}${f.n} ${STAT_SHORT[f.stat]}`;
    case 'con': return `${f.who === 'foe' ? 'FOE ' : ''}${f.n > 0 ? '+' : ''}${f.n} CON`;
    case 'acc': return `${f.who === 'foe' ? 'FOE ' : ''}${f.n > 0 ? '+' : ''}${f.n} ACC`;
    case 'add': return f.c === 'focus' ? `CRIT +${f.n * 10}%` : f.c === 'braced' ? 'NO CRITS' : f.c === 'charge' ? `NEXT +${f.n}%` : f.c === 'extra' ? `+${f.n} HITS` : f.c === 'expose' ? 'EXPOSE' : f.c === 'regen' ? 'REGEN' : `${f.who === 'foe' && f.c !== 'poison' ? 'FOE ' : ''}+${f.n} ${COUNTER_NAME[f.c].toUpperCase()}`;
    case 'thorns': return 'THORNS';
    case 'guard': return 'GUARD';
    case 'heal': return `HEAL ${f.pct}%`;
    case 'healBench': return 'HEAL ALL';
    case 'cleanse': return 'CLEANSE';
    case 'strip': return 'STRIP';
    case 'steal': return 'STEAL';
    case 'draw': return `DRAW +${f.n}`;
    case 'fester': return 'POISON ×2';
    case 'burst': return 'BURST';
    case 'pop': return 'POP';
    default: return '';
  }
}
