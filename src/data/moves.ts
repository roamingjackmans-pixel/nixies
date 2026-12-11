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
P('pitterpat', 'Pitter Patter', 'flurry', 1, 90, 3);
P('nibbles', 'Nibble Nibble', 'flurry', 1, 92, 2, { onHit: [add('mom', 1)] });
U('getgoing', 'Get Going', 'flurry', 1, [add('mom', 3), up('spe')]);
P('slaphappy', 'Slap Happy', 'flurry', 2, 63, 4);
P('scratchfest', 'Scratch Fest', 'flurry', 2, 57, 4, { onHit: [add('mom', 1)] });
P('onetwothree', 'One Two Three', 'flurry', 2, 86, 3);
P('snowball', 'Snowball', 'flurry', 2, 68, 2, { growHits: true });
U('extrahelping', 'Extra Helping', 'flurry', 2, [add('extra', 2)], { quick: true });
P('pecksalot', 'Pecks-a-Lot', 'flurry', 3, 71, 3, { prio: 1 });
P('drumroll', 'Drum Roll', 'flurry', 3, 67, 6);
U('rhythm', 'Find the Rhythm', 'flurry', 3, [add('mom', 5), { k: 'draw', n: 1 }]);
P('zoomies', 'Zoomies', 'flurry', 3, 69, 5, { onHit: [add('mom', 1)], fx: [{ k: 'stage', who: 'self', stat: 'def', n: -1 }] });
P('tickles', 'Thousand Tickles', 'flurry', 4, 43, 9);
P('grandfinale', 'Grand Finale', 'flurry', 4, 117, 3, { scale: { per: 'mom', pct: 5, max: 100 } });
P('stampede', 'Tiny Stampede', 'flurry', 4, 85, 5, { onHit: [add('mom', 1)] });

// ------------------------------------------------------------------ Slugger: one enormous hit
P('wallop', 'Wallop', 'slugger', 1, 206);
U('windup', 'Wind Up', 'slugger', 1, [add('charge', 100)]);
P('cheapshot', 'Cheap Shot', 'slugger', 1, 112, 1, { prio: 1 });
P('haymaker', 'Haymaker', 'slugger', 2, 246, 1, { prio: -1 });
U('flex', 'Flex', 'slugger', 2, [up('atk', 2)]);
P('bodycheck', 'Body Check', 'slugger', 2, 233, 1, { recoil: 20 });
P('canopener', 'Can Opener', 'slugger', 2, 204, 1, { pierce: 0.5 });
P('suplex', 'Suplex', 'slugger', 3, 215, 1, { fx: [down('spe')] });
U('holdthat', 'Hold That Thought', 'slugger', 3, [add('charge', 150), guard(180)], { prio: 1 });
P('closingtime', 'Closing Time', 'slugger', 3, 165, 1, { scale: { per: 'foeLowHp', pct: 100 } });
P('truegrit', 'True Grit', 'slugger', 3, 207, 1, { pierce: 1 });
P('anvildrop', 'Anvil Drop', 'slugger', 4, 389, 1, { prio: -1 });
P('piledriver', 'Piledriver', 'slugger', 4, 321, 1, { recoil: 15 });
P('thebigone', 'The Big One', 'slugger', 4, 455, 1, { exhaust: true });

// ------------------------------------------------------------------ Bulwark: Defense, Guard, Constitution
U('hunker', 'Hunker Down', 'bulwark', 1, [guard(330)], { prio: 1 });
U('standfirm', 'Stand Firm', 'bulwark', 1, [con(1)]);
P('shieldbash', 'Shield Bash', 'bulwark', 1, 275, 1, { stat: 'def' });
U('thickskin', 'Thick Skin', 'bulwark', 2, [up('def', 2)]);
U('brickwall', 'Brick Wall', 'bulwark', 2, [con(3, 1), guard(220)], { prio: 1 });
P('bellyflop', 'Belly Flop', 'bulwark', 2, 310, 1, { stat: 'def' });
U('waititout', 'Wait It Out', 'bulwark', 2, [heal(15), up('def')]);
U('mirrorpolish', 'Mirror Polish', 'bulwark', 2, [up('spd', 2)]);
P('landslide', 'Landslide', 'bulwark', 3, 131, 3, { stat: 'def' });
U('fortify', 'Fortify', 'bulwark', 3, [up('def'), up('spd'), con(1)]);
U('immovable', 'Immovable', 'bulwark', 3, [con(2), { k: 'stage', who: 'self', stat: 'spe', n: -1 }]);
U('bunker', 'Bunker', 'bulwark', 3, [guard(700)], { prio: 1, exhaust: true });
P('sitonit', 'Sit On It', 'bulwark', 4, 583, 1, { stat: 'def', prio: -1 });
P('doorslam', 'Door Slam', 'bulwark', 4, 400, 1, { stat: 'def', fx: [guard(180)] });

// ------------------------------------------------------------------ Mystic: special attacks, Mana
S('glimmer', 'Glimmer', 'mystic', 1, 201);
U('hum', 'Hum', 'mystic', 1, [add('mana', 3), up('spd')]);
S('manabolt', 'Mana Bolt', 'mystic', 1, 127, 1, { fx: [add('mana', 1)] });
S('bigidea', 'Big Idea', 'mystic', 2, 137, 1, { scale: { per: 'mana', pct: 45 }, spend: 'mana' });
U('deepthought', 'Deep Thought', 'mystic', 2, [up('spa', 2)]);
S('starfall', 'Starfall', 'mystic', 2, 76, 3);
U('ward', 'Ward', 'mystic', 2, [guard(330, 'spd')], { prio: 1 });
S('braindrain', 'Brain Drain', 'mystic', 2, 232, 1, { fx: [down('spd')] });
S('mindspike', 'Mind Spike', 'mystic', 3, 211, 1, { pierce: 0.5 });
U('overthink', 'Overthink', 'mystic', 3, [add('mana', 4), { k: 'stage', who: 'self', stat: 'def', n: -1 }]);
S('nova', 'Nova', 'mystic', 3, 189, 1, { scale: { per: 'mana', pct: 50 }, spend: 'mana' });
S('prismray', 'Prism Ray', 'mystic', 3, 266);
S('moonbeam', 'Moonbeam', 'mystic', 4, 244, 1, { fx: [add('mana', 2)] });
S('supernova', 'Supernova', 'mystic', 4, 335, 1, { scale: { per: 'mana', pct: 50 }, spend: 'mana', exhaust: true });

// ------------------------------------------------------------------ Venom: Poison
P('sting', 'Sting', 'venom', 1, 177, 1, { fx: [poison(4)] });
S('spittake', 'Spit Take', 'venom', 1, 199, 1, { fx: [poison(4)] });
U('sneeze', 'Sneeze', 'venom', 1, [poison(6)]);
P('biteybite', 'Bitey Bite', 'venom', 2, 106, 2, { onHit: [poison(1)] });
U('fester', 'Fester', 'venom', 2, [{ k: 'fester', mult: 2, max: 8 }]);
S('aftertaste', 'Aftertaste', 'venom', 2, 206, 1, { scale: { per: 'foePoison', pct: 15, max: 150 } });
P('numbinglick', 'Numbing Lick', 'venom', 2, 182, 1, { fx: [poison(2), down('spe')] });
U('miasma', 'Miasma', 'venom', 3, [poison(5), down('spd')]);
P('needlerain', 'Needle Rain', 'venom', 3, 61, 5, { onHit: [poison(1)] });
U('popit', 'Pop It', 'venom', 3, [{ k: 'burst', n: 3 }]);
S('goopwave', 'Goop Wave', 'venom', 3, 247, 1, { fx: [poison(3)] });
U('slowburn', 'Slow Burn', 'venom', 3, [poison(7)], { prio: -1 });
S('plagueparty', 'Plague Party', 'venom', 4, 122, 1, { fx: [poison(8)], exhaust: true });
P('lastbite', 'Last Bite', 'venom', 4, 208, 1, { scale: { per: 'foePoison', pct: 12, max: 180 }, fx: [poison(2)] });

// ------------------------------------------------------------------ Spiker: Thorns
U('bristle', 'Bristle', 'spiker', 1, [thorns(60)]);
P('prickle', 'Prickle', 'spiker', 1, 125, 1, { fx: [thorns(25)] });
U('quillup', 'Quill Up', 'spiker', 1, [guard(240), thorns(30)], { prio: 1 });
P('barbedhug', 'Barbed Hug', 'spiker', 2, 729, 1, { stat: 'thorns' });
P('rightback', 'Right Back At You', 'spiker', 2, 179, 1, { prio: -1, scale: { per: 'took', pct: 150 } });
U('cactusstance', 'Cactus Stance', 'spiker', 2, [thorns(60), up('def')]);
P('pincushion', 'Pin Cushion', 'spiker', 2, 98, 3, { fx: [thorns(25)] });
U('spite', 'Spite', 'spiker', 3, [thorns(150, 1), guard(180)], { prio: 1 });
P('urchinroll', 'Urchin Roll', 'spiker', 3, 398, 1, { stat: 'def', fx: [thorns(30)] });
U('donttouch', "Don't Touch Me", 'spiker', 3, [thorns(55), con(1)]);
P('splinter', 'Splinter', 'spiker', 3, 184, 1, { fx: [poison(3)] });
U('hugofdoom', 'Hug of Doom', 'spiker', 4, [thorns(180)], { exhaust: true });
P('brambleslam', 'Bramble Slam', 'spiker', 4, 910, 1, { stat: 'thorns' });
P('needleburst', 'Needle Burst', 'spiker', 4, 237, 3, { stat: 'thorns' });

// ------------------------------------------------------------------ Nurturer: healing and draining
U('snuggle', 'Snuggle', 'nurturer', 1, [heal(30)]);
U('lullaby', 'Lullaby', 'nurturer', 1, [down('atk'), down('spa'), heal(10)]);
S('smooch', 'Smooch', 'nurturer', 1, 146, 1, { drain: 50 });
P('clingyhug', 'Clingy Hug', 'nurturer', 2, 172, 1, { drain: 50 });
U('freshlinens', 'Fresh Linens', 'nurturer', 2, [{ k: 'cleanse' }, heal(18)]);
U('cozyblanket', 'Cozy Blanket', 'nurturer', 2, [add('regen', 4)]);
U('therethere', 'There There', 'nurturer', 2, [heal(24), up('def'), up('spd')]);
U('grouphug', 'Group Hug', 'nurturer', 3, [heal(20), { k: 'healBench', pct: 12 }]);
S('bloom', 'Bloom', 'nurturer', 3, 225, 1, { drain: 40 });
P('toughlove', 'Tough Love', 'nurturer', 3, 225, 1, { fx: [heal(14)] });
U('teatime', 'Tea Time', 'nurturer', 3, [heal(48)], { prio: -1 });
P('heartfeltslam', 'Heartfelt Slam', 'nurturer', 3, 34, 1, { stat: 'hp' });
U('potluck', 'Potluck', 'nurturer', 4, [heal(15), { k: 'healBench', pct: 15 }, { k: 'draw', n: 1 }]);
U('goodnight', "Good Night's Sleep", 'nurturer', 4, [heal(65), { k: 'cleanse' }], { exhaust: true });
S('bearhug', 'Bear Hug', 'nurturer', 4, 299, 1, { drain: 45 });

// ------------------------------------------------------------------ Berserker: pay HP, hit harder when hurt
P('tantrum', 'Tantrum', 'berserker', 1, 143, 1, { scale: { per: 'missingHp', pct: 1, max: 100 } });
U('seered', 'See Red', 'berserker', 1, [up('atk', 2), { k: 'stage', who: 'self', stat: 'def', n: -1 }]);
P('faceplant', 'Faceplant', 'berserker', 1, 191, 1, { recoil: 30 });
P('allin', 'All In', 'berserker', 2, 206, 1, { cost: 12 });
U('adrenaline', 'Adrenaline', 'berserker', 2, [up('spe'), add('charge', 30)], { cost: 10, quick: true });
P('thrashabout', 'Thrash About', 'berserker', 2, 80, 3, { recoil: 15 });
P('lastgasp', 'Last Gasp', 'berserker', 2, 122, 1, { scale: { per: 'missingHp', pct: 2, max: 200 } });
U('nottoday', 'Not Today', 'berserker', 3, [add('endure', 1)], { quick: true, cost: 10 });
U('goferal', 'Go Feral', 'berserker', 3, [up('atk', 3)], { cost: 25 });
P('soreloser', 'Sore Loser', 'berserker', 3, 259, 1, { drain: 40 });
S('primalscream', 'Primal Scream', 'berserker', 3, 277, 1, { cost: 10, fx: [down('def')] });
P('blindfury', 'Blind Fury', 'berserker', 4, 334, 1, { fx: [{ k: 'stage', who: 'self', stat: 'def', n: -1 }, { k: 'stage', who: 'self', stat: 'spd', n: -1 }] });
P('meltdown', 'Meltdown', 'berserker', 4, 483, 1, { cost: 35, exhaust: true });
P('rampage', 'Rampage', 'berserker', 4, 111, 4, { recoil: 20, scale: { per: 'missingHp', pct: 1, max: 100 } });

// ------------------------------------------------------------------ Trickster: Quick moves, draws, Dodge, speed
P('quickjab', 'Quick Jab', 'trickster', 1, 70, 1, { quick: true, pierce: 1 });
U('shufflestep', 'Shuffle Step', 'trickster', 1, [up('spe', 1, 2), { k: 'draw', n: 1 }], { quick: true });
U('duck', 'Duck!', 'trickster', 1, [add('dodge', 1)], { prio: 1 });
S('zipzap', 'Zip Zap', 'trickster', 2, 57, 1, { quick: true, pierce: 1 });
P('blur', 'Blur', 'trickster', 2, 148, 1, { stat: 'spe' });
P('yoink', 'Yoink', 'trickster', 2, 178, 1, { fx: [{ k: 'steal' }] });
P('tagyoureit', "Tag, You're It", 'trickster', 2, 200, 1, { fx: [{ k: 'swapOut' }] });
U('sleightofpaw', 'Sleight of Paw', 'trickster', 3, [{ k: 'draw', n: 2 }], { quick: true });
U('doubletime', 'Double Time', 'trickster', 2, [up('spe', 2)]);
P('ambush', 'Ambush', 'trickster', 3, 171, 1, { scale: { per: 'first', pct: 80 } });
P('lapthem', 'Lap Them', 'trickster', 3, 75, 3, { stat: 'spe' });
U('aceup', 'Ace Up the Sleeve', 'trickster', 3, [add('charge', 40)], { quick: true });
U('decoy', 'Decoy', 'trickster', 3, [add('dodge', 1), up('spe')], { prio: 1, exhaust: true });
P('madeyoulook', 'Made You Look', 'trickster', 4, 73, 1, { prio: 2, fx: [add('stun', 1, 'foe')], exhaust: true });
U('smokebomb', 'Smoke Bomb', 'trickster', 4, [add('dodge', 2), { k: 'draw', n: 1 }], { prio: 1, exhaust: true });
P('blink', 'Blink Strike', 'trickster', 4, 205, 1, { stat: 'spe' });

// ------------------------------------------------------------------ Saboteur: makes everything worse for the foe
P('trip', 'Trip', 'saboteur', 1, 170, 1, { fx: [con(-1, 3, 'foe')] });
U('heckle', 'Heckle', 'saboteur', 1, [down('atk', 2), down('spa')]);
P('rust', 'Rust', 'saboteur', 1, 188, 1, { fx: [down('atk')] });
S('unravel', 'Unravel', 'saboteur', 1, 195, 1, { fx: [down('spa')] });
P('nitpick', 'Nitpick', 'saboteur', 2, 97, 3);
U('wardrobe', 'Wardrobe Malfunction', 'saboteur', 2, [add('expose', 4, 'foe')]);
U('wetblanket', 'Wet Blanket', 'saboteur', 2, [down('atk'), down('spa'), down('spe')]);
U('loosenscrews', 'Loosen Screws', 'saboteur', 2, [con(-1, undefined, 'foe'), add('expose', 2, 'foe')]);
U('gaslight', 'Gaslight', 'saboteur', 2, [down('spa', 2), down('spe')]);
U('confiscate', 'Confiscate', 'saboteur', 3, [{ k: 'strip' }]);
U('paperjam', 'Paper Jam', 'saboteur', 3, [add('jam', 1, 'foe'), down('spe')]);
P('kneecap', 'Kneecap', 'saboteur', 3, 264, 1, { fx: [con(-2, 2, 'foe')] });
P('pileon', 'Pile On', 'saboteur', 2, 209, 1, { acc: 90, scale: { per: 'foeDebuffs', pct: 30, max: 240 } });
S('jinx', 'Jinx', 'saboteur', 2, 224, 1, { scale: { per: 'foeDebuffs', pct: 30, max: 240 } });
U('burstbubble', 'Burst Bubble', 'saboteur', 3, [{ k: 'pop' }, add('expose', 1, 'foe')], { quick: true });
P('demolition', 'Demolition', 'saboteur', 4, 278, 1, { fx: [add('expose', 2, 'foe'), con(-1, 3, 'foe')] });
S('audit', 'Audit', 'saboteur', 4, 282, 1, { fx: [down('spa'), add('expose', 2, 'foe')] });

// ------------------------------------------------------------------ signature moves (starters and legendaries)
P('confetticannon', 'Confetti Cannon', 'flurry', 4, 64, 7, { onHit: [add('mom', 1)] });
P('fortressfall', 'Fortress Fall', 'bulwark', 4, 442, 1, { stat: 'def', fx: [con(1)] });
S('grandtheory', 'Grand Theory', 'mystic', 4, 300, 1, { scale: { per: 'mana', pct: 40 }, spend: 'mana', fx: [up('spa')] });
S('dreameater', 'Sweet Dreams', 'nurturer', 4, 260, 1, { drain: 50, fx: [down('spa')] });
P('worldender', 'Bedtime', 'slugger', 4, 400, 1, { pierce: 0.3 });
S('entropy', 'Entropy', 'saboteur', 4, 200, 1, { fx: [down('def'), down('spd'), down('atk'), down('spa')] });
P('timeskip', 'Time Skip', 'trickster', 4, 115, 1, { quick: true, stat: 'spe' });
S('lastcall', 'Last Call', 'venom', 4, 164, 1, { fx: [poison(6), { k: 'burst', n: 1 }] });

// ------------------------------------------------------------------ 1.1.0: luck. Moves that aim, blind and look for the soft spot
// Accuracy is always the user's own: these raise it, lower the foe's, or (a few reckless ones) lower the user's. Nothing
// makes a Nixie harder to hit. Focus makes critical hits likelier; Braced keeps them off you.
U('zeroin', 'Zero In', 'any', 1, [add('focus', 2)]);
U('squint', 'Squint', 'any', 1, [aim(1)]);
U('sandkick', 'Sand Kick', 'any', 1, [blind(1)]);
P('luckyswing', 'Lucky Swing', 'any', 2, 175, 1, { crit: 25 });
S('flash', 'Flash', 'any', 2, 150, 1, { fx: [blind(1)] });
U('steadynerves', 'Steady Nerves', 'any', 2, [aim(2), add('braced', 2)]);
P('wildswing', 'Wild Swing', 'any', 3, 300, 1, { acc: 75 });
S('wildbeam', 'Wild Beam', 'any', 3, 300, 1, { acc: 75 });

P('flutterkick', 'Flutter Kick', 'flurry', 1, 61, 4);
P('hailofblows', 'Hail of Blows', 'flurry', 2, 68, 4, { crit: 10 });
U('eyesonprize', 'Eyes on the Prize', 'flurry', 2, [aim(1), add('mom', 2)], { quick: true });
P('whirlwind', 'Whirlwind', 'flurry', 3, 60, 4, { fx: [blind(1)] });
P('peppering', 'Peppering', 'flurry', 3, 50, 6);
P('stormofblows', 'Storm of Blows', 'flurry', 4, 49, 8, { acc: 85 });

P('bullrush', 'Bull Rush', 'slugger', 1, 207, 1, { acc: 85 });
U('sizeup', 'Size Them Up', 'slugger', 1, [add('focus', 1), add('charge', 40)]);
P('crackback', 'Crack Back', 'slugger', 2, 230, 1, { crit: 20 });
P('groundpound', 'Ground Pound', 'slugger', 3, 224, 1, { fx: [blind(1)] });
U('deepfocus', 'Deep Focus', 'slugger', 3, [add('focus', 3), aim(1)]);
P('knockout', 'Knockout Punch', 'slugger', 4, 413, 1, { acc: 80, crit: 15 });

U('headdown', 'Head Down', 'bulwark', 1, [guard(200), add('braced', 3)], { prio: 1 });
P('shouldercharge', 'Shoulder Charge', 'bulwark', 2, 260, 1, { stat: 'def', acc: 90 });
U('bedrock', 'Bedrock', 'bulwark', 2, [con(1), add('braced', 3)]);
P('rockfall', 'Rockfall', 'bulwark', 3, 136, 3, { stat: 'def', acc: 85 });
U('dustcloud', 'Dust Cloud', 'bulwark', 3, [blind(2), guard(150)]);
P('tremor', 'Tremor', 'bulwark', 4, 391, 1, { stat: 'def', acc: 85, fx: [blind(1)] });

S('pinpoint', 'Pinpoint', 'mystic', 1, 165, 1, { sure: true });
U('thirdeye', 'Third Eye', 'mystic', 2, [aim(2), add('mana', 2)]);
S('glare', 'Glare', 'mystic', 2, 180, 1, { fx: [blind(1)] });
S('starshower', 'Star Shower', 'mystic', 3, 88, 4, { acc: 90 });
U('foresight', 'Foresight', 'mystic', 3, [add('focus', 2), aim(1), add('mana', 1)]);
S('comet', 'Comet', 'mystic', 4, 364, 1, { acc: 80, fx: [add('mana', 1)] });

U('inkspray', 'Ink Spray', 'venom', 1, [poison(2), blind(1)]);
U('toxicmist', 'Toxic Mist', 'venom', 2, [poison(5), blind(1)]);
P('venomfang', 'Venom Fang', 'venom', 2, 174, 1, { crit: 20, fx: [poison(3)] });
S('acidrain', 'Acid Rain', 'venom', 3, 87, 3, { onHit: [poison(1)], fx: [down('spd')] });
S('blight', 'Blight', 'venom', 4, 219, 1, { acc: 85, fx: [poison(6)] });

U('caltrops', 'Caltrops', 'spiker', 1, [thorns(45), aim(1)]);
P('quillvolley', 'Quill Volley', 'spiker', 2, 117, 3, { acc: 90, fx: [thorns(15)] });
U('bramblepatch', 'Bramble Patch', 'spiker', 2, [thorns(50), blind(1)]);
P('spikeslam', 'Spike Slam', 'spiker', 3, 378, 1, { stat: 'def', fx: [thorns(20)] });
P('ironmaiden', 'Iron Maiden', 'spiker', 4, 810, 1, { stat: 'thorns', acc: 85 });

U('warmmilk', 'Warm Milk', 'nurturer', 1, [heal(22), add('braced', 2)]);
S('kindlight', 'Kind Light', 'nurturer', 2, 187, 1, { drain: 40, fx: [blind(1)] });
U('eyedrops', 'Eye Drops', 'nurturer', 2, [aim(2), { k: 'cleanse' }]);
P('mamabear', 'Mama Bear', 'nurturer', 3, 217, 1, { drain: 35, crit: 15 });
U('sanctuary', 'Sanctuary', 'nurturer', 4, [heal(30), add('braced', 3), add('regen', 3)]);

P('swingwildly', 'Swing Wildly', 'berserker', 1, 199, 1, { acc: 85, recoil: 10 });
U('bloodlust', 'Bloodlust', 'berserker', 2, [add('focus', 2), up('atk')], { cost: 10 });
P('savagebite', 'Savage Bite', 'berserker', 2, 182, 1, { crit: 25, scale: { per: 'missingHp', pct: 1, max: 100 } });
U('seethe', 'Seethe', 'berserker', 3, [add('focus', 3), dizzy(1), up('atk')]);
P('berserk', 'Berserk', 'berserker', 4, 142, 3, { acc: 80, recoil: 15, scale: { per: 'missingHp', pct: 1, max: 100 } });

U('pocketsand', 'Pocket Sand', 'trickster', 1, [blind(1)], { quick: true });
P('lowblow', 'Low Blow', 'trickster', 2, 92, 1, { stat: 'spe', crit: 30 });
U('smokemirrors', 'Smoke and Mirrors', 'trickster', 2, [blind(1), { k: 'draw', n: 1 }], { quick: true });
P('misdirection', 'Misdirection', 'trickster', 3, 134, 1, { stat: 'spe', sure: true });
U('deadeye', 'Dead Eye', 'trickster', 3, [aim(1), add('focus', 2)], { quick: true });
P('vanishingact', 'Vanishing Act', 'trickster', 4, 231, 1, { stat: 'spe', crit: 25 });

U('evileye', 'Evil Eye', 'saboteur', 1, [blind(1), down('atk')]);
U('smudgelens', 'Smudge the Lens', 'saboteur', 2, [blind(2)]);
P('misprint', 'Misprint', 'saboteur', 2, 185, 1, { fx: [blind(1)] });
U('redherring', 'Red Herring', 'saboteur', 3, [blind(1), add('expose', 1, 'foe'), down('spe')]);
S('hex', 'Hex', 'saboteur', 3, 225, 1, { scale: { per: 'foeDebuffs', pct: 25, max: 200 }, fx: [blind(1)] });
U('blackout', 'Blackout', 'saboteur', 4, [blind(3), add('jam', 1, 'foe')], { exhaust: true });

// ------------------------------------------------------------------ 1.1.0: a move of its own for every family
// (kits.ts SIG_OF says whose is whose; each family learns its own late, after its last evolution)
P('peckorder', 'Pecking Order', 'flurry', 3, 61, 5, { prio: 1, crit: 10 });
P('hivemind', 'Hive Mind', 'flurry', 3, 47, 7, { onHit: [add('mom', 1)] });
P('gnawgnaw', 'Gnaw Gnaw Gnaw', 'flurry', 3, 63, 5, { pierce: 0.25 });
P('rabbitpunch', 'Rabbit Punches', 'flurry', 3, 69, 4, { prio: 1 });
P('feedingfrenzy', 'Feeding Frenzy', 'flurry', 3, 56, 6, { drain: 20 });
P('tapdance', 'Tap Dance', 'flurry', 3, 39, 8, { fx: [blind(1)] });
P('otterauto', 'Otter Auto', 'flurry', 3, 75, 5, { sure: true });
P('galeforce', 'Gale Force', 'flurry', 4, 72, 5, { onHit: [add('mom', 1)], fx: [blind(1)] });
P('chainlightning', 'Chain Lightning', 'flurry', 4, 51, 6, { crit: 15 });
P('sandblast', 'Sandblast', 'flurry', 3, 57, 5, { fx: [blind(1)] });
S('sunbeams', 'Sunbeams', 'flurry', 4, 57, 6);
P('cuttingwind', 'Cutting Wind', 'flurry', 4, 70, 4, { crit: 25, pierce: 0.3 });

P('bearknuckles', 'Bear Knuckles', 'slugger', 3, 372, 1, { acc: 90 });
P('crusherclaw', 'Crusher Claw', 'slugger', 3, 326, 1, { pierce: 0.3 });
P('batteringram', 'Battering Ram', 'slugger', 3, 383, 1, { recoil: 20 });
P('pouchpunch', 'Pouch Punch', 'slugger', 3, 232, 1, { prio: 1 });
P('snapshot', 'Snap Shot', 'slugger', 4, 290, 1, { prio: 1, crit: 20, acc: 90 });
P('antlerclash', 'Antler Clash', 'slugger', 3, 310, 1, { fx: [con(-1, 2, 'foe')] });
P('hippoflop', 'Hippo Flop', 'slugger', 3, 339, 1, { acc: 85 });
P('faultline', 'Fault Line', 'slugger', 4, 419, 1, { acc: 85, fx: [blind(1)] });
P('magmajaws', 'Magma Jaws', 'slugger', 4, 383, 1, { crit: 15, fx: [add('expose', 1, 'foe')] });
P('lodestone', 'Lodestone Pull', 'slugger', 3, 271, 1, { sure: true });
P('meteorstrike', 'Meteor Strike', 'slugger', 4, 406, 1, { acc: 75, crit: 20 });
P('stormhorns', 'Storm Horns', 'slugger', 4, 310, 1, { fx: [down('spe')] });

U('hideinshell', 'Hide in the Shell', 'bulwark', 3, [guard(500), add('braced', 2)], { prio: 1 });
P('rolldownhill', 'Roll Downhill', 'bulwark', 3, 157, 3, { stat: 'def', acc: 90 });
U('steep', 'Steep', 'bulwark', 3, [heal(25), up('def'), con(1)]);
P('dungball', 'Dung Ball', 'bulwark', 3, 449, 1, { stat: 'def', acc: 85 });
U('woolwall', 'Wool Wall', 'bulwark', 3, [guard(300, 'spd'), up('spd')]);
U('loafabout', 'Loaf About', 'bulwark', 3, [heal(30), con(1)], { prio: -1 });
U('vaultdoor', 'Vault Door', 'bulwark', 4, [guard(650), con(2, 1)], { prio: 1 });
P('tailclub', 'Tail Club', 'bulwark', 4, 344, 1, { stat: 'def', crit: 15 });
U('packice', 'Pack Ice', 'bulwark', 3, [guard(300), add('braced', 3), up('def')]);
P('ironcharge', 'Iron Charge', 'bulwark', 3, 438, 1, { stat: 'def', acc: 90 });
U('livingreef', 'Living Reef', 'bulwark', 4, [guard(260, 'spd'), add('regen', 3), con(1)]);
P('basaltcolumn', 'Basalt Column', 'bulwark', 4, 411, 1, { stat: 'def', acc: 85, prio: -1 });

S('candleinthedark', 'Candle in the Dark', 'mystic', 3, 288, 1, { fx: [blind(1)] });
S('cramsession', 'Cram Session', 'mystic', 3, 150, 1, { scale: { per: 'mana', pct: 40 }, spend: 'mana', fx: [add('mana', 1)] });
S('glowsting', 'Glow Sting', 'mystic', 3, 225, 1, { fx: [poison(3)] });
S('foxfire', 'Foxfire', 'mystic', 3, 97, 3, { crit: 15 });
S('transmute', 'Transmute', 'mystic', 3, 258, 1, { fx: [{ k: 'steal' }] });
S('blackhole', 'Black Hole', 'mystic', 4, 279, 1, { acc: 85, fx: [down('spe')] });
S('starlight', 'Starlight', 'mystic', 4, 313, 1, { sure: true });
S('aurora', 'Aurora', 'mystic', 4, 300, 1, { fx: [add('mana', 2), blind(1)] });
S('moonphase', 'Moon Phase', 'mystic', 3, 214, 1, { fx: [heal(15)] });
S('deeptime', 'Deep Time', 'mystic', 4, 218, 1, { scale: { per: 'played', pct: 30, max: 150 } });
S('daydream', 'Daydream', 'mystic', 3, 256, 1, { fx: [add('jam', 1, 'foe')] });

P('rattlebite', 'Rattle Bite', 'venom', 3, 183, 1, { crit: 20, fx: [poison(3)] });
S('toadtoxin', 'Toad Toxin', 'venom', 3, 173, 1, { fx: [poison(5)] });
U('dramahiss', 'Drama Hiss', 'venom', 3, [poison(4), down('atk'), blind(1)]);
U('stinkbomb', 'Stink Bomb', 'venom', 3, [poison(5), blind(2)]);
S('slimetrail', 'Slime Trail', 'venom', 3, 211, 1, { fx: [poison(3), down('spe')] });
P('scornsting', 'Scorn Sting', 'venom', 3, 219, 1, { crit: 15, fx: [poison(4)] });
P('spinebarrage', 'Spine Barrage', 'venom', 4, 58, 4, { acc: 90, onHit: [poison(1)] });
U('sporecloud', 'Spore Cloud', 'venom', 4, [poison(6), blind(1), add('jam', 1, 'foe')]);
P('acidetch', 'Acid Etch', 'venom', 3, 211, 1, { pierce: 0.5, fx: [poison(2)] });
P('septicbite', 'Septic Bite', 'venom', 4, 164, 1, { acc: 90, fx: [poison(8)] });
S('hotair', 'Hot Air', 'venom', 3, 194, 1, { fx: [poison(4), down('spa')] });
S('nightshade', 'Nightshade', 'venom', 4, 183, 1, { scale: { per: 'foePoison', pct: 12, max: 150 }, fx: [poison(3)] });

P('pricklyhug', 'Prickly Hug', 'spiker', 3, 449, 1, { stat: 'thorns', fx: [thorns(20)] });
U('needlewall', 'Needle Wall', 'spiker', 3, [thorns(90), guard(150)]);
P('spinewheel', 'Spine Wheel', 'spiker', 3, 372, 1, { stat: 'def', fx: [thorns(25)] });
S('thornwhip', 'Thorn Whip', 'spiker', 3, 206, 1, { fx: [thorns(30)] });
P('spikedtail', 'Spiked Tail', 'spiker', 3, 236, 1, { crit: 15, fx: [thorns(15)] });
U('wrapitup', 'Wrap It Up', 'spiker', 3, [thorns(70), con(1), heal(10)]);
P('scaleshot', 'Scale Shot', 'spiker', 3, 87, 3, { stat: 'def', acc: 90 });
S('staticquills', 'Static Quills', 'spiker', 4, 167, 1, { fx: [thorns(30), down('spe')] });
U('noondaysun', 'Noonday Sun', 'spiker', 4, [thorns(80), aim(1), up('def')]);
U('hoarfrost', 'Hoarfrost', 'spiker', 3, [thorns(60), add('braced', 2), guard(150)]);
P('bramblecharge', 'Bramble Charge', 'spiker', 4, 217, 1, { fx: [thorns(35)] });
U('crownofthorns', 'Crown of Thorns', 'spiker', 4, [thorns(140), con(1)], { exhaust: true });

U('fluffup', 'Fluff Up', 'nurturer', 3, [heal(20), guard(200, 'spd'), up('spd')]);
S('doeeyes', 'Doe Eyes', 'nurturer', 3, 237, 1, { drain: 40, fx: [down('atk')] });
U('motherhen', 'Mother Hen', 'nurturer', 3, [heal(20), { k: 'healBench', pct: 20 }]);
U('eucalyptus', 'Eucalyptus Nap', 'nurturer', 3, [heal(45), add('braced', 2)], { prio: -1 });
U('hotspring', 'Hot Spring', 'nurturer', 3, [add('regen', 5), { k: 'cleanse' }]);
U('slowdance', 'Slow Dance', 'nurturer', 3, [heal(25), down('spe'), up('def')]);
S('homecooking', 'Home Cooking', 'nurturer', 3, 273, 1, { drain: 45 });
S('springwater', 'Spring Water', 'nurturer', 4, 261, 1, { drain: 50, fx: [{ k: 'cleanse' }] });
U('dawnchorus', 'Dawn Chorus', 'nurturer', 4, [heal(30), { k: 'healBench', pct: 15 }, aim(1)]);
P('mossmaul', 'Moss Maul', 'nurturer', 3, 247, 1, { drain: 35 });
S('hearthglow', 'Hearth Glow', 'nurturer', 4, 297, 1, { drain: 40, fx: [add('regen', 2)] });
U('raindance', 'Rain Dance', 'nurturer', 4, [add('regen', 4), { k: 'healBench', pct: 10 }, blind(1)]);

P('mauling', 'Mauling', 'berserker', 3, 113, 3, { scale: { per: 'missingHp', pct: 1, max: 100 } });
P('honkattack', 'Honk Attack', 'berserker', 3, 236, 1, { recoil: 10, fx: [down('def')] });
P('anklebiter', 'Ankle Biter', 'berserker', 3, 89, 4, { prio: 1, recoil: 10 });
P('hangrychomp', 'Hangry Chomp', 'berserker', 3, 277, 1, { drain: 30, cost: 8 });
P('stomp', 'Elephant Stomp', 'berserker', 3, 348, 1, { acc: 85, recoil: 15 });
S('dawnofdoom', 'Dawn of Doom', 'berserker', 3, 288, 1, { cost: 10, fx: [blind(1)] });
P('bloodinwater', 'Blood in the Water', 'berserker', 4, 236, 1, { crit: 15, scale: { per: 'foeLowHp', pct: 80 } });
S('wildfire', 'Wildfire', 'berserker', 4, 297, 1, { cost: 15, fx: [poison(3)] });
P('grudgematch', 'Grudge Match', 'berserker', 3, 199, 1, { prio: -1, scale: { per: 'took', pct: 150 } });
P('ashfall', 'Ashfall', 'berserker', 4, 304, 1, { acc: 85, fx: [blind(1)] });
P('glacierfang', 'Glacier Fang', 'berserker', 4, 365, 1, { crit: 20, recoil: 15 });

P('fivefinger', 'Five Finger Swipe', 'trickster', 3, 189, 1, { fx: [{ k: 'steal' }] });
P('shinything', 'Shiny Thing', 'trickster', 3, 121, 1, { stat: 'spe', fx: [{ k: 'strip' }] });
P('weaselout', 'Weasel Out', 'trickster', 3, 154, 1, { prio: 1, fx: [{ k: 'swapOut' }] });
U('blendin', 'Blend In', 'trickster', 3, [blind(1), up('spe')]);
P('nightflight', 'Night Flight', 'trickster', 3, 72, 3, { stat: 'spe', crit: 15 });
U('inkcloud', 'Ink Cloud', 'trickster', 3, [blind(2), { k: 'draw', n: 1 }]);
P('shadowstep', 'Shadow Step', 'trickster', 4, 227, 1, { stat: 'spe', crit: 30 });
S('prismflash', 'Prism Flash', 'trickster', 4, 189, 1, { sure: true, fx: [blind(1)] });
U('mirage', 'Mirage', 'trickster', 3, [blind(2), add('focus', 1)]);
P('glintdive', 'Glint Dive', 'trickster', 4, 230, 1, { stat: 'spe', prio: 1, acc: 90 });
S('willowisp', 'Will of the Wisp', 'trickster', 3, 148, 1, { fx: [blind(1), poison(2)] });

P('hairball', 'Hairball', 'saboteur', 3, 224, 1, { fx: [blind(1), down('spe')] });
P('chewwires', 'Chew the Wires', 'saboteur', 3, 240, 1, { fx: [add('jam', 1, 'foe')] });
U('mothdust', 'Moth Dust', 'saboteur', 3, [blind(2), down('spa')]);
U('pigeonhole', 'Pigeonhole', 'saboteur', 3, [down('atk'), down('spa'), blind(1)]);
P('borethrough', 'Bore Through', 'saboteur', 3, 236, 1, { pierce: 0.5, fx: [con(-1, 2, 'foe')] });
U('paperwork', 'Paperwork', 'saboteur', 3, [add('jam', 1, 'foe'), down('spe', 2)]);
U('passtheblame', 'Pass the Blame', 'saboteur', 3, [{ k: 'cleanse' }, down('atk'), blind(1)]);
S('illomen', 'Ill Omen', 'saboteur', 4, 224, 1, { scale: { per: 'foeDebuffs', pct: 25, max: 200 }, fx: [blind(1)] });
P('frostbite', 'Frostbite', 'saboteur', 4, 235, 1, { fx: [down('spe', 2)] });
U('drought', 'Drought', 'saboteur', 4, [down('spd'), down('def'), add('expose', 2, 'foe')]);
S('thelure', 'The Lure', 'saboteur', 4, 242, 1, { fx: [blind(2)] });
U('eclipse', 'Eclipse', 'saboteur', 4, [blind(2), down('atk'), down('spa')], { exhaust: true });

// ------------------------------------------------------------------ 2026-12-06: enough moves that no two families of
// a style learn alike (data/learnsets.ts hands them out). Many trade sureness for power: a move that lands half the
// time hits much harder, or poisons much more, than its sure-footed cousin.

// Flurry
U('warmup', 'Warm Up', 'flurry', 1, [add('mom', 2), add('extra', 1)]);
U('tapfeet', 'Tap Your Feet', 'flurry', 1, [add('mom', 2), aim(1)]);
U('sugarrush', 'Sugar Rush', 'flurry', 1, [add('mom', 4), dizzy(1)]);
U('pickuppace', 'Pick Up the Pace', 'flurry', 2, [up('spe'), add('extra', 1)], { quick: true });
U('hypesong', 'Hype Song', 'flurry', 2, [add('mom', 4), { k: 'draw', n: 1 }]);
U('secondgear', 'Second Gear', 'flurry', 3, [add('mom', 5), up('spe')]);
U('caffeinedrip', 'Caffeine Drip', 'flurry', 3, [add('extra', 3), add('mom', 2)]);
U('crowdsurf', 'Crowd Surf', 'flurry', 3, [add('mom', 3), add('focus', 2)]);
U('fullsend', 'Full Send', 'flurry', 4, [add('mom', 8), add('extra', 2)], { exhaust: true });
U('encore', 'Encore', 'flurry', 4, [add('extra', 3), { k: 'draw', n: 2 }], { quick: true });
P('flappyhands', 'Flappy Hands', 'flurry', 2, 54, 5, { acc: 80 });
P('papercuts', 'Papercut Storm', 'flurry', 4, 39, 12, { acc: 70 });
P('hammertime', 'Hammer Time', 'flurry', 4, 99, 5, { acc: 90, onHit: [add('mom', 1)] });

// Slugger
P('knucklesandwich', 'Knuckle Sandwich', 'slugger', 1, 246, 1, { acc: 75 });
P('suckerpunch', 'Sucker Punch', 'slugger', 2, 280, 1, { acc: 70, crit: 15 });
P('wreckingball', 'Wrecking Ball', 'slugger', 4, 574, 1, { acc: 65 });
P('pancakepress', 'Pancake Press', 'slugger', 4, 421, 1, { acc: 90, fx: [down('spe')] });
P('skyuppercut', 'Sky Uppercut', 'slugger', 4, 373, 1, { crit: 25 });
P('smashmouth', 'Smash Mouth', 'slugger', 4, 458, 1, { recoil: 20 });
P('lastword', 'The Last Word', 'slugger', 4, 342, 1, { sure: true, prio: -1 });
U('crackknuckles', 'Crack Knuckles', 'slugger', 1, [add('charge', 60)]);
U('chalkup', 'Chalk Up', 'slugger', 1, [aim(1), add('charge', 30)]);
U('staredown', 'Stare Down', 'slugger', 1, [down('def'), add('focus', 1)], { acc: 90 });
U('gameface', 'Game Face', 'slugger', 2, [up('atk'), add('braced', 2)]);
U('bigwindup', 'Big Wind-Up', 'slugger', 3, [add('charge', 200)], { prio: -1 });
U('pumpup', 'Pump Up', 'slugger', 3, [up('atk', 2), add('focus', 1)]);
U('trashtalk', 'Trash Talk', 'slugger', 3, [down('def', 2)], { acc: 85 });
U('breathein', 'Breathe In', 'slugger', 3, [heal(15), add('charge', 80)]);
U('lineitup', 'Line It Up', 'slugger', 3, [aim(2), add('focus', 2)]);
U('goforbroke', 'Go for Broke', 'slugger', 4, [add('charge', 300), dizzy(1)]);
U('inthezone', 'In the Zone', 'slugger', 4, [up('atk', 2), add('focus', 3)], { exhaust: true });

// Bulwark
P('hipbump', 'Hip Bump', 'bulwark', 1, 260, 1, { stat: 'def' });
P('shove', 'Shove', 'bulwark', 1, 162, 1, { stat: 'def', fx: [down('spe')] });
P('pebbletoss', 'Pebble Toss', 'bulwark', 1, 111, 3, { stat: 'def', acc: 80 });
P('shellslam', 'Shell Slam', 'bulwark', 2, 317, 1, { stat: 'def', acc: 90, fx: [guard(80)] });
P('rollout', 'Roll Out', 'bulwark', 2, 112, 3, { stat: 'def' });
P('deadweight', 'Dead Weight', 'bulwark', 2, 381, 1, { stat: 'def', acc: 75 });
P('ricochet', 'Ricochet', 'bulwark', 2, 284, 1, { stat: 'def', fx: [con(1)] });
P('clampdown', 'Clamp Down', 'bulwark', 2, 332, 1, { stat: 'def', fx: [con(-1, 2, 'foe')] });
P('avalanche', 'Avalanche', 'bulwark', 3, 170, 3, { stat: 'def', acc: 80 });
P('crushingweight', 'Crushing Weight', 'bulwark', 3, 391, 1, { stat: 'def', prio: -1 });
P('mountainfall', 'Mountainfall', 'bulwark', 4, 508, 1, { stat: 'def', acc: 70 });
P('plateshift', 'Plate Shift', 'bulwark', 4, 394, 1, { stat: 'def', acc: 90, fx: [blind(1)] });
P('steamroller', 'Steamroller', 'bulwark', 4, 410, 1, { stat: 'def', fx: [down('spe')] });
P('ironwill', 'Iron Will', 'bulwark', 4, 386, 1, { stat: 'def', fx: [con(1), guard(120)] });
P('screeslide', 'Scree Slide', 'bulwark', 4, 173, 3, { stat: 'def', acc: 85 });
P('dropanchor', 'Drop Anchor', 'bulwark', 4, 499, 1, { stat: 'def', prio: -1, acc: 90 });
P('bastionbash', 'Bastion Bash', 'bulwark', 4, 411, 1, { stat: 'def', sure: true });
P('tectonic', 'Tectonic Shift', 'bulwark', 4, 629, 1, { stat: 'def', acc: 55 });
U('sandbags', 'Sandbags', 'bulwark', 3, [guard(400), add('braced', 2)]);
U('greatwall', 'Great Wall', 'bulwark', 4, [guard(500), con(1)], { prio: 1 });
U('stoneskin', 'Stone Skin', 'bulwark', 4, [up('def', 2), up('spd', 2)], { exhaust: true });
U('dugin', 'Dug In', 'bulwark', 4, [con(2), heal(20)]);

// Mystic
S('sparkle', 'Sparkle', 'mystic', 1, 220, 1, { acc: 80 });
S('arcanebolt', 'Arcane Bolt', 'mystic', 2, 143, 1, { fx: [add('mana', 2)] });
S('brainwave', 'Brainwave', 'mystic', 2, 262, 1, { acc: 75 });
S('eventhorizon', 'Event Horizon', 'mystic', 4, 416, 1, { acc: 70, fx: [add('mana', 1)] });
S('astrallance', 'Astral Lance', 'mystic', 4, 279, 1, { sure: true });
S('cosmicray', 'Cosmic Ray', 'mystic', 4, 202, 1, { scale: { per: 'mana', pct: 60 }, spend: 'mana' });
S('quasar', 'Quasar', 'mystic', 4, 119, 3, { acc: 85, crit: 10 });
U('meditate', 'Meditate', 'mystic', 1, [add('mana', 2), aim(1)]);
U('incense', 'Incense', 'mystic', 1, [add('mana', 3), heal(8)]);
U('channel', 'Channel', 'mystic', 2, [add('mana', 5)], { prio: -1 });
U('crystalball', 'Crystal Ball', 'mystic', 2, [add('focus', 2), { k: 'draw', n: 1 }]);
U('innerpeace', 'Inner Peace', 'mystic', 3, [add('mana', 3), up('spa'), up('spd')]);
U('mindgames', 'Mind Games', 'mystic', 3, [down('spa', 2), blind(1)], { acc: 85 });
U('enlightenment', 'Enlightenment', 'mystic', 4, [add('mana', 8)], { exhaust: true });
U('astralprojection', 'Astral Projection', 'mystic', 4, [guard(400, 'spd'), add('mana', 3)], { prio: 1 });
U('tarot', 'Tarot Reading', 'mystic', 4, [add('focus', 3), aim(2), add('mana', 2)]);
U('mindblank', 'Mind Blank', 'mystic', 4, [add('jam', 1, 'foe'), down('spa', 2)], { acc: 80 });

// Venom
S('drool', 'Drool', 'venom', 1, 158, 1, { acc: 85, fx: [poison(5)] });
P('barbedtail', 'Barbed Tail', 'venom', 2, 211, 1, { acc: 85, fx: [poison(5)] });
S('spitball', 'Spitball', 'venom', 2, 86, 3, { acc: 90, onHit: [poison(1)] });
S('toxicwaste', 'Toxic Waste', 'venom', 4, 237, 1, { acc: 60, fx: [poison(8)] });
P('deathroll', 'Death Roll', 'venom', 4, 219, 1, { acc: 90, fx: [poison(5), down('spe')] });
S('corrode', 'Corrode', 'venom', 4, 187, 1, { fx: [poison(4), down('spd', 2)] });
P('fangsout', 'Fangs Out', 'venom', 4, 94, 4, { acc: 75, onHit: [poison(2)] });
S('witchesbrew', "Witch's Brew", 'venom', 4, 189, 1, { scale: { per: 'foePoison', pct: 15, max: 200 }, fx: [poison(3)] });
U('cough', 'Cough', 'venom', 1, [poison(5)]);
U('hayfever', 'Hay Fever', 'venom', 1, [poison(8)], { acc: 50 });
U('swampgas', 'Swamp Gas', 'venom', 2, [poison(6), down('spe')], { acc: 80 });
U('slowrot', 'Slow Rot', 'venom', 3, [{ k: 'fester', mult: 2, max: 10 }], { acc: 90 });
U('nausea', 'Nausea', 'venom', 3, [poison(4), down('atk'), down('spa')]);
U('infect', 'Infect', 'venom', 3, [poison(10)], { acc: 60 });
U('epidemic', 'Epidemic', 'venom', 4, [poison(12)], { acc: 70 });
U('quarantine', 'Quarantine', 'venom', 4, [poison(6), add('jam', 1, 'foe')], { acc: 85 });
U('incubate', 'Incubate', 'venom', 4, [{ k: 'fester', mult: 3, max: 12 }], { acc: 75 });
U('popgoes', 'Pop Goes the Weasel', 'venom', 4, [{ k: 'burst', n: 5 }], { acc: 85 });

// Spiker
P('pokepoke', 'Poke Poke', 'spiker', 1, 83, 2, { fx: [thorns(15)] });
P('thistle', 'Thistle Swipe', 'spiker', 1, 210, 1, { acc: 80, fx: [thorns(30)] });
P('spikybump', 'Spiky Bump', 'spiker', 2, 540, 1, { stat: 'thorns', acc: 85 });
P('burrbarrage', 'Burr Barrage', 'spiker', 2, 69, 4, { acc: 85, fx: [thorns(20)] });
P('cactuscrush', 'Cactus Crush', 'spiker', 4, 1111, 1, { stat: 'thorns', acc: 70 });
P('pinwheel', 'Pinwheel', 'spiker', 4, 188, 4, { stat: 'thorns', acc: 90 });
P('quillmissile', 'Quill Missile', 'spiker', 4, 252, 1, { acc: 90, fx: [thorns(40)] });
P('hedgerow', 'Hedgerow', 'spiker', 4, 827, 1, { stat: 'thorns', fx: [thorns(20)] });
P('porcupinepounce', 'Porcupine Pounce', 'spiker', 4, 258, 1, { crit: 20, fx: [thorns(25)] });
U('roughedges', 'Rough Edges', 'spiker', 1, [thorns(40), up('def')]);
U('sharpenquills', 'Sharpen Quills', 'spiker', 1, [thorns(90)], { prio: -1 });
U('stickyburrs', 'Sticky Burrs', 'spiker', 2, [thorns(50), down('spe')], { acc: 85 });
U('curlup', 'Curl Up', 'spiker', 2, [thorns(45), guard(200)], { prio: 1 });
U('barbedwire', 'Barbed Wire', 'spiker', 3, [thorns(110)]);
U('thicket', 'Thicket', 'spiker', 3, [thorns(70), add('braced', 2), con(1)]);
U('pricklypear', 'Prickly Pear', 'spiker', 4, [thorns(100), heal(25)]);
U('ironspikes', 'Iron Spikes', 'spiker', 4, [thorns(200)], { exhaust: true, prio: -1 });
U('pokethebear', 'Poke the Bear', 'spiker', 4, [thorns(80), up('def', 2)]);

// Nurturer
S('airkiss', 'Air Kiss', 'nurturer', 1, 164, 1, { acc: 85, drain: 40 });
P('nuzzle', 'Nuzzle', 'nurturer', 1, 125, 1, { drain: 60 });
P('pillowfight', 'Pillow Fight', 'nurturer', 1, 71, 2, { drain: 30 });
S('lovebomb', 'Love Bomb', 'nurturer', 2, 217, 1, { acc: 85, drain: 40 });
P('headpat', 'Head Pat', 'nurturer', 2, 147, 1, { drain: 40, fx: [heal(8)] });
S('rayofsunshine', 'Ray of Sunshine', 'nurturer', 2, 174, 1, { drain: 45 });
P('tuckin', 'Tuck In', 'nurturer', 2, 182, 1, { drain: 35, fx: [down('spe')] });
S('lifeforce', 'Life Force', 'nurturer', 3, 287, 1, { acc: 80, drain: 50 });
P('piggyback', 'Piggyback', 'nurturer', 3, 225, 1, { drain: 40, fx: [add('regen', 2)] });
S('mothersday', "Mother's Day", 'nurturer', 4, 307, 1, { acc: 85, drain: 50 });
P('smother', 'Smother', 'nurturer', 4, 390, 1, { acc: 80, drain: 30 });
S('tendermercy', 'Tender Mercy', 'nurturer', 4, 302, 1, { drain: 60 });
S('greenhouse', 'Greenhouse', 'nurturer', 4, 300, 1, { drain: 40, fx: [add('regen', 3)] });
P('hugitout', 'Hug It Out', 'nurturer', 4, 347, 1, { drain: 45, fx: [{ k: 'cleanse' }] });
S('fullbloom', 'Full Bloom', 'nurturer', 4, 451, 1, { acc: 65, drain: 40 });
S('kindwords', 'Kind Words', 'nurturer', 4, 247, 1, { sure: true, drain: 50, fx: [down('atk')] });
U('chickensoup', 'Chicken Soup', 'nurturer', 3, [heal(35), { k: 'cleanse' }]);
U('familydinner', 'Family Dinner', 'nurturer', 4, [heal(25), { k: 'healBench', pct: 20 }]);
U('spaday', 'Spa Day', 'nurturer', 4, [add('regen', 6), add('braced', 2)]);

// Berserker
P('redmist', 'Red Mist', 'berserker', 2, 261, 1, { acc: 80, recoil: 20 });
P('chompchomp', 'Chomp Chomp', 'berserker', 2, 98, 2, { scale: { per: 'missingHp', pct: 1, max: 100 } });
P('warpath', 'Warpath', 'berserker', 4, 430, 1, { acc: 85, cost: 20 });
P('frenzy', 'Frenzy', 'berserker', 4, 107, 5, { acc: 75, recoil: 20 });
P('vengeance', 'Vengeance', 'berserker', 4, 278, 1, { prio: -1, scale: { per: 'took', pct: 120 } });
P('laststand', 'Last Stand', 'berserker', 4, 205, 1, { scale: { per: 'missingHp', pct: 2, max: 200 } });
S('screamfest', 'Scream Fest', 'berserker', 4, 383, 1, { acc: 85, cost: 15, fx: [down('def')] });
U('snarl', 'Snarl', 'berserker', 1, [up('atk'), down('def')], { acc: 90 });
U('beatchest', 'Beat Your Chest', 'berserker', 1, [up('atk'), add('focus', 1)], { cost: 5 });
U('pumped', 'Pumped', 'berserker', 1, [add('charge', 50), dizzy(1)]);
U('warcry', 'War Cry', 'berserker', 2, [up('atk', 2)], { cost: 12 });
U('gritteeth', 'Grit Your Teeth', 'berserker', 3, [add('endure', 1), heal(12)]);
U('bloodboil', 'Blood Boil', 'berserker', 3, [up('atk', 3), dizzy(1)]);
U('stokefire', 'Stoke the Fire', 'berserker', 3, [add('charge', 120)], { cost: 15 });
U('unleash', 'Unleash', 'berserker', 4, [up('atk', 3), up('spe', 2)], { cost: 30, exhaust: true });
U('deathwish', 'Death Wish', 'berserker', 4, [add('endure', 2), up('atk', 2)], { cost: 20 });
U('bloodthirst', 'Bloodthirst', 'berserker', 4, [add('focus', 4), up('atk')], { cost: 10 });

// Trickster
P('cheekypoke', 'Cheeky Poke', 'trickster', 1, 145, 1, { stat: 'spe', acc: 90, crit: 20 });
P('pickpocket', 'Pickpocket', 'trickster', 2, 145, 1, { acc: 85, fx: [{ k: 'steal' }] });
P('juke', 'Juke', 'trickster', 2, 103, 2, { stat: 'spe' });
P('phantomstrike', 'Phantom Strike', 'trickster', 4, 284, 1, { stat: 'spe', acc: 80, crit: 20 });
P('rugpull', 'Rug Pull', 'trickster', 4, 179, 1, { stat: 'spe', fx: [{ k: 'strip' }] });
P('flashstep', 'Flash Step', 'trickster', 4, 76, 3, { stat: 'spe', prio: 1 });
P('lastlaugh', 'Last Laugh', 'trickster', 4, 222, 1, { stat: 'spe', sure: true });
P('cardtrick', 'Card Trick', 'trickster', 4, 152, 1, { stat: 'spe', acc: 90, fx: [{ k: 'draw', n: 2 }] });
U('wink', 'Wink', 'trickster', 1, [add('focus', 1), { k: 'draw', n: 1 }], { quick: true });
U('hallofmirrors', 'Hall of Mirrors', 'trickster', 3, [add('dodge', 1), blind(1)], { prio: 1 });
U('greatescape', 'Great Escape', 'trickster', 4, [add('dodge', 2), up('spe', 2)], { exhaust: true });

// Saboteur
P('spanner', 'Spanner in the Works', 'saboteur', 1, 179, 1, { acc: 90, fx: [con(-1, 2, 'foe')] });
S('badvibes', 'Bad Vibes', 'saboteur', 2, 224, 1, { acc: 85, fx: [down('spd')] });
P('tripwire', 'Tripwire', 'saboteur', 2, 191, 1, { fx: [down('spe', 2)] });
S('fineprint', 'Fine Print', 'saboteur', 3, 241, 1, { acc: 85, scale: { per: 'foeDebuffs', pct: 30, max: 240 } });
P('sabotage', 'Sabotage', 'saboteur', 3, 257, 1, { acc: 80, fx: [add('expose', 2, 'foe')] });
S('hostiletakeover', 'Hostile Takeover', 'saboteur', 4, 300, 1, { acc: 80, fx: [{ k: 'strip' }, down('spa')] });
P('wreckit', 'Wreck It', 'saboteur', 4, 343, 1, { acc: 75, fx: [con(-2, 3, 'foe')] });
S('foreclosure', 'Foreclosure', 'saboteur', 4, 246, 1, { sure: true, scale: { per: 'foeDebuffs', pct: 25, max: 200 } });
P('kickthetable', 'Kick the Table', 'saboteur', 4, 249, 1, { fx: [down('atk'), down('def')] });
S('redtape', 'Red Tape', 'saboteur', 4, 208, 1, { fx: [add('jam', 1, 'foe'), add('expose', 1, 'foe')] });
U('smearcampaign', 'Smear Campaign', 'saboteur', 4, [down('atk', 2), down('spa', 2)], { acc: 80 });
U('cutthebrakes', 'Cut the Brakes', 'saboteur', 4, [down('spe', 3), add('expose', 2, 'foe')], { acc: 85 });

// (a second handful, where the first left a style short)
P('flickflack', 'Flick Flack', 'flurry', 2, 74, 3, { crit: 15 });
P('ratatat', 'Ratatat', 'flurry', 4, 61, 7, { onHit: [add('mom', 1)] });
P('windmill', 'Windmill Slaps', 'flurry', 4, 135, 4, { acc: 65 });
U('feelthebeat', 'Feel the Beat', 'flurry', 4, [add('mom', 6), up('spe'), aim(1)]);
U('victorylap', 'Victory Lap', 'flurry', 4, [add('extra', 2), add('mom', 4), heal(10)]);
P('rockbottom', 'Rock Bottom', 'slugger', 4, 574, 1, { acc: 55 });
P('heavyhitter', 'Heavy Hitter', 'slugger', 4, 442, 1, { pierce: 0.5 });
P('landmass', 'Landmass', 'bulwark', 4, 426, 1, { stat: 'def', crit: 15 });
U('shellshock', 'Shell Shock', 'bulwark', 4, [guard(350), add('braced', 3), up('def')], { prio: 1 });
S('mindmeld', 'Mind Meld', 'mystic', 2, 225, 1, { fx: [down('spa')] });
S('lucidity', 'Lucid Dream', 'mystic', 2, 254, 1, { acc: 85, fx: [add('mana', 1)] });
S('singularity', 'Singularity', 'mystic', 4, 516, 1, { acc: 60 });
S('northernlight', 'Northern Lights', 'mystic', 4, 132, 3, { fx: [add('mana', 1)] });
S('omen', 'Omen', 'mystic', 4, 318, 1, { crit: 20, fx: [blind(1)] });
U('thirdwish', 'Third Wish', 'mystic', 4, [add('mana', 4), heal(20)]);
S('venomspit', 'Venom Spit', 'venom', 2, 193, 1, { sure: true, fx: [poison(3)] });
P('rustynail', 'Rusty Nail', 'venom', 2, 243, 1, { acc: 80, fx: [poison(6)] });
P('cobrastrike', 'Cobra Strike', 'venom', 4, 275, 1, { prio: 1, acc: 85, fx: [poison(4)] });
S('pestilence', 'Pestilence', 'venom', 4, 137, 1, { fx: [poison(10)], acc: 65 });
P('caltropkick', 'Caltrop Kick', 'spiker', 1, 159, 1, { fx: [thorns(20)] });
P('thornyhug', 'Thorny Hug', 'spiker', 2, 625, 1, { stat: 'thorns', fx: [thorns(15)] });
P('spikestorm', 'Spike Storm', 'spiker', 4, 138, 4, { acc: 80, fx: [thorns(15)] });
P('morningstar', 'Morning Star', 'spiker', 4, 1008, 1, { stat: 'thorns', prio: -1 });
U('onemorestory', 'One More Story', 'nurturer', 4, [heal(40), add('braced', 2)], { prio: -1 });
U('housecall', 'House Call', 'nurturer', 4, [{ k: 'cleanse' }, add('regen', 4), heal(15)]);
P('tempertantrum', 'Temper Tantrum', 'berserker', 2, 230, 1, { recoil: 10, fx: [down('def')] });
P('biteback', 'Bite Back', 'berserker', 2, 154, 1, { scale: { per: 'took', pct: 120 } });
P('lastroar', 'Last Roar', 'berserker', 4, 509, 1, { acc: 70, recoil: 25 });
P('sidestep', 'Sidestep Slap', 'trickster', 2, 138, 1, { stat: 'spe', prio: 1 });
P('sleeper', 'Sleeper Hit', 'trickster', 4, 281, 1, { stat: 'spe', acc: 75 });
P('trickshot', 'Trick Shot', 'trickster', 4, 169, 1, { stat: 'spe', crit: 35 });
S('loophole', 'Loophole', 'saboteur', 2, 213, 1, { fx: [down('def')] });
S('papertrail', 'Paper Trail', 'saboteur', 4, 285, 1, { acc: 85, fx: [add('jam', 1, 'foe')] });
U('blacklist', 'Blacklist', 'saboteur', 4, [add('expose', 3, 'foe'), blind(1)], { acc: 80 });
U('ghosting', 'Ghosting', 'saboteur', 4, [down('spe', 2), down('spa'), blind(1)]);

// ------------------------------------------------------------------ 1.1.0: the strongest moves can miss
// (and the sneakiest look for the soft spot). Written here rather than above so the old list reads as it always did.
const MISSES: Record<string, number> = {
  showstopper: 90, lightshow: 90, haymaker: 90, anvildrop: 80, piledriver: 90, thebigone: 75, sitonit: 80, doorslam: 90,
  fortressfall: 85, supernova: 85, plagueparty: 90, brambleslam: 85, needleburst: 90, meltdown: 80, rampage: 90,
  blindfury: 85, demolition: 90, worldender: 85, nogginknock: 90, bodycheck: 90,
  // 2026-12-06: misses all the way down, not only at the top (the owner: Sneeze is about 90%)
  sneeze: 90, spittake: 90, faceplant: 90, bellyflop: 90, starfall: 90, slaphappy: 90, wallop: 90, snowball: 90,
  numbinglick: 90, rust: 90, unravel: 95, glimmer: 95, tantrum: 95, heckle: 90, gaslight: 85, wetblanket: 85,
  flutterkick: 85, pitterpat: 95, drumroll: 90, peppering: 85, lapthem: 90, urchinroll: 90, allin: 90, bloom: 90,
  mindspike: 95,
};
const CRITS: Record<string, number> = { cheapshot: 15, ambush: 25, blink: 20, quickjab: 15, madeyoulook: 30, closingtime: 20, kneecap: 15, tantrum: 10 };
for (const m of list) {
  if (MISSES[m.id]) m.acc = MISSES[m.id];
  if (CRITS[m.id]) m.crit = CRITS[m.id];
}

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
      if (f.c === 'focus') return `Critical hit chance +${f.n * 10} in 100`;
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
const extras = new Map<Move, string>();

/**
 * The rules text without what the battle screen's boxes show (damage, accuracy, hits): what else the move does.
 * '' for a plain attack.
 */
export function moreText(m: Move): string {
  let t = extras.get(m);
  if (t === undefined) extras.set(m, (t = describeNow(m, true)));
  return t;
}
/** the rules text of a move, written from its fields */
export function describe(m: Move): string {
  let t = described.get(m);
  if (t === undefined) described.set(m, (t = describeNow(m)));
  return t;
}

function describeNow(m: Move, boxed = false): string {
  if (m.text) return m.text;
  const parts: string[] = [];
  if (m.cat !== 'util') {
    const stat = m.stat === 'def' ? 'DEF' : m.stat === 'spe' ? 'SPE' : m.stat === 'hp' ? 'max HP' : m.stat === 'thorns' ? 'Thorns' : m.cat === 'phys' ? 'ATK' : 'SPA';
    const kind = m.cat === 'phys' ? 'Physical' : 'Special';
    // (boxed: the damage, the accuracy and the hits have boxes of their own; only an unusual stat is said)
    if (!boxed) parts.push(`${kind}. ${m.pow}% of ${stat}${(m.hits ?? 1) > 1 ? `, ${m.hits} hits` : ''}`);
    else if (m.stat) parts.push(`Works off ${stat}, not ${m.cat === 'phys' ? 'ATK' : 'SPA'}`);
    if (m.sure) parts.push('Never misses');
    else if ((m.acc ?? 100) < 100 && !boxed) parts.push(`Lands ${m.acc}% of the time`);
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
    else if ((m.acc ?? 100) < 100 && !boxed) parts.push(`Lands ${m.acc}% of the time`);
  }
  if (m.cost) parts.push(`Costs ${m.cost}% HP`);
  parts.push(...fxTexts(m.fx ?? []));
  if (m.prio) parts.push(m.prio > 0 ? 'Goes first' : 'Goes last');
  if (m.quick) parts.push('Quick: play one more move this turn');
  if (m.exhaust) parts.push('Once per battle');
  return parts.length ? `${parts.join('. ')}.` : '';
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
