// Items, snacks (for befriending wild Nixies), mixtapes (teach a move, never used up) and key items.
import type { ItemDef } from '../game/types';
import { MOVES } from './moves';

const list: ItemDef[] = [
  // ---- healing and care
  { id: 'juicebox', name: 'Juice Box', pocket: 'items', desc: 'Heals a Nixie by 60 HP. Apple. It is always apple.', price: 150, heal: 60 },
  { id: 'smoothie', name: 'Smoothie', pocket: 'items', desc: 'Heals a Nixie by 160 HP. Contains kale; do not tell them.', price: 450, heal: 160 },
  { id: 'proteinshake', name: 'Protein Shake', pocket: 'items', desc: 'Heals a Nixie by 400 HP. Tastes like chalk and ambition.', price: 1100, heal: 400 },
  { id: 'brunch', name: 'Full Brunch', pocket: 'items', desc: 'Heals a Nixie completely. Bottomless.', price: 2400, heal: 99999 },
  { id: 'smellingsalts', name: 'Smelling Salts', pocket: 'items', desc: 'Wakes a knocked-out Nixie with half its HP.', price: 1200, revive: 50 },
  { id: 'espresso', name: 'Triple Espresso', pocket: 'items', desc: 'Wakes a knocked-out Nixie with all of its HP and several opinions.', price: 4000, revive: 100 },
  { id: 'antacid', name: 'Antacid', pocket: 'items', desc: 'Clears Poison from the Nixie that is out.', price: 120, cure: true },
  { id: 'chewtoy', name: 'Chew Toy', pocket: 'items', desc: 'A Nixie that plays with it likes you more.', price: 600, bond: 25 },
  { id: 'birthdaycake', name: 'Birthday Cake', pocket: 'items', desc: 'Raises a Nixie one level. It is nobody\'s birthday.', price: 4800, levelUp: true },
  // ---- effort gummies
  { id: 'gummyhp', name: 'Hearty Gummy', pocket: 'items', desc: 'Adds effort to a Nixie\'s HP.', price: 3000, ev: 0 },
  { id: 'gummyatk', name: 'Spicy Gummy', pocket: 'items', desc: 'Adds effort to a Nixie\'s Attack.', price: 3000, ev: 1 },
  { id: 'gummydef', name: 'Chewy Gummy', pocket: 'items', desc: 'Adds effort to a Nixie\'s Defense.', price: 3000, ev: 2 },
  { id: 'gummyspa', name: 'Fizzy Gummy', pocket: 'items', desc: 'Adds effort to a Nixie\'s Sp. Atk.', price: 3000, ev: 3 },
  { id: 'gummyspd', name: 'Minty Gummy', pocket: 'items', desc: 'Adds effort to a Nixie\'s Sp. Def.', price: 3000, ev: 4 },
  { id: 'gummyspe', name: 'Sour Gummy', pocket: 'items', desc: 'Adds effort to a Nixie\'s Speed.', price: 3000, ev: 5 },
  // ---- things some Nixies evolve with
  { id: 'glowstick', name: 'Glow Stick', pocket: 'items', desc: 'Left over from a festival. Certain Nixies cannot look away.', price: 3000, evoItem: true },
  { id: 'plantfood', name: 'Plant Food', pocket: 'items', desc: 'Triple strength. The label has a warning in four languages.', price: 3000, evoItem: true },
  { id: 'scentedcandle', name: 'Scented Candle', pocket: 'items', desc: '"Ocean Regret." Certain Nixies respond to it. Strongly.', price: 3000, evoItem: true },
  { id: 'oldsweater', name: 'Old Sweater', pocket: 'items', desc: 'Wool. Slightly haunted. Something has been nibbling it.', price: 3000, evoItem: true },
  { id: 'blueprints', name: 'Blueprints', pocket: 'items', desc: 'Plans for a building with no doors. Somebody small has big ideas.', price: 3000, evoItem: true },
  // ---- breeder gear: handed to the Nanny at the Daycare, who keeps using it until you take it back
  { id: 'eggcozy', name: 'Egg Cozy', pocket: 'items', desc: 'Daycare gear. Knitted, snug, slightly too warm. While the Nanny has it, your eggs hatch twice as fast.', price: 3000, gear: 'hatch' },
  { id: 'moodlighting', name: 'Mood Lighting', pocket: 'items', desc: 'Daycare gear. A lamp with one setting. While the Nanny has it, her guests make eggs twice as fast.', price: 3000, gear: 'pace' },
  { id: 'babybook', name: 'Baby Book', pocket: 'items', desc: 'Daycare gear. Each parent passes on two genes instead of one.', price: 5000, gear: 'each2' },
  { id: 'spittingimage', name: 'Spitting Image', pocket: 'items', desc: 'Daycare gear. A tiny portrait. The parent you pick passes on three genes, the other one.', price: 5000, gear: 'one3' },
  { id: 'familytree', name: 'Family Tree', pocket: 'items', desc: 'Daycare gear. Each parent passes on three genes, so all six come from the family.', price: 15000, gear: 'each3' },
  { id: 'carboncopy', name: 'Carbon Copy', pocket: 'items', desc: 'Daycare gear. The parent you pick passes on five genes, the other one. Triplicate not included.', price: 15000, gear: 'one5' },
  { id: 'milkmansnote', name: 'Milkman\'s Note', pocket: 'items', desc: 'Daycare gear. Two pints, and come in for a cuppa. Neither parent passes on any genes: all six are rolled fresh. Nobody asks.', price: 5000, gear: 'fresh' },
  { id: 'glitterybed', name: 'Glittery Bed', pocket: 'items', desc: 'Daycare gear. The Nanny\'s gift to a Champion. Sequins, a canopy, a smell of victory. While she has it, a glittering egg is three times as likely.', gear: 'glitter' },
  // ---- to sell
  { id: 'giftcard', name: 'Gift Card', pocket: 'items', desc: 'For a shop that closed. Sells for a decent price anyway.', sell: 2500 },
  { id: 'shinyrock', name: 'Shiny Rock', pocket: 'items', desc: 'A rock. Shiny. People pay for these.', sell: 800 },
  { id: 'loosechange', name: 'Loose Change', pocket: 'items', desc: 'Found in a couch. Sell it for what it says on the coins.', sell: 300 },
  // ---- snacks: how you make friends
  { id: 'snack', name: 'Snack', pocket: 'treats', desc: 'Offer it to a wild Nixie. Works better when it is worn out.', price: 100, treat: 1 },
  { id: 'goodsnack', name: 'Good Snack', pocket: 'treats', desc: 'The name-brand kind. Wild Nixies can tell.', price: 300, treat: 1.5 },
  { id: 'fancysnack', name: 'Fancy Snack', pocket: 'treats', desc: 'Has a little flag in it. Twice as tempting as a Snack.', price: 700, treat: 2 },
  { id: 'midnightsnack', name: 'Midnight Snack', pocket: 'treats', desc: 'Irresistible at night and in caves. Ordinary otherwise.', price: 500, treat: 1, treatRule: 'night' },
  { id: 'comfortfood', name: 'Comfort Food', pocket: 'treats', desc: 'Works wonders on a Nixie that is having a very bad day (low HP).', price: 500, treat: 1, treatRule: 'low' },
  { id: 'freesample', name: 'Free Sample', pocket: 'treats', desc: 'Best offered the moment you meet. After the first turn it is just a small snack.', price: 500, treat: 1, treatRule: 'quick' },
  { id: 'theusual', name: 'The Usual', pocket: 'treats', desc: 'Much better on kinds of Nixie you have already befriended.', price: 500, treat: 1, treatRule: 'repeat' },
  { id: 'forbiddensnack', name: 'Forbidden Snack', pocket: 'treats', desc: 'Nobody will say what is in it. It has never been refused.', treat: 255, treatRule: 'sure' },
  // ---- key items
  { id: 'nixipedia', name: 'Nixipedia', pocket: 'key', desc: 'An app that writes down every Nixie you meet. It also tracks your steps. You did not ask it to.' },
  { id: 'katana', name: 'Katana', pocket: 'key', desc: 'Cuts through bamboo thickets. You bought it at a mall in a previous life.' },
  { id: 'fireworks', name: 'Box of Fireworks', pocket: 'key', desc: 'Blows cracked boulders apart. Technically illegal in this county.' },
  { id: 'flamingo', name: 'Inflatable Flamingo', pocket: 'key', desc: 'Paddle across water in style. Seats one, plus dignity, which it does not seat.' },
  { id: 'headlamp', name: 'Headlamp', pocket: 'key', desc: 'Lights up dark caves. Makes you look like a dentist.' },
  { id: 'scooter', name: 'Mom\'s Scooter', pocket: 'key', desc: 'Hold B to go fast (or set it to always on in the title Settings, and hold B to walk). She wants it back with a full charge.' },
  { id: 'retreat', name: 'Quick Retreat', pocket: 'key', desc: 'A big red button. Takes you back to the last Care Club you rested at, from anywhere but the League, and your Nixies get fussed over. Dusty never uses his. He says running is for cowards and joggers.' },
  { id: 'treadmill', name: 'Treadmill', pocket: 'key', desc: 'Folds flat. Set it down anywhere and run in place, four times as fast as a scooter. Every stride counts as a step: eggs come sooner and hatch sooner. The Snack Chef used it twice.' },
  { id: 'teleporter', name: 'Teleporter', pocket: 'key', desc: 'Takes you to the front door of any Care Club you have been to, or of Mom\'s house: pick one on the Map. Do not ask where you are in between.' },
  { id: 'glitterbomb', name: 'Glitter Bomb', pocket: 'key', desc: 'Dr. Fennimore\'s prize for befriending all 253 kinds of Nixie. Glittering Nixies turn up four times as often, wild ones and eggs. Like all glitter, it never fully goes away.' },
  { id: 'leaguepass', name: 'League Lanyard', pocket: 'key', desc: 'Gets you into the World Tamer League. Do not laminate it.' },
  { id: 'staffbadge', name: 'Synergy Badge', pocket: 'key', desc: 'Your old Synergy Solutions staff badge. Nobody ever switched it off. The photo is you, two years and one haircut ago.' },
];

// one mixtape for every move worth teaching
const TAPES: [string, number][] = [
  ['bigbonk', 1500], ['shimmerbeam', 1500], ['shakeitoff', 1200], ['deepbreath', 1200], ['nogginknock', 1800], ['rumble', 3000], ['dazzle', 3000], ['secondwind', 2500],
  ['slaphappy', 2000], ['extrahelping', 2500], ['drumroll', 3500], ['haymaker', 2500], ['flex', 2000], ['canopener', 2500], ['truegrit', 3500],
  ['thickskin', 2000], ['brickwall', 2500], ['fortify', 3500], ['bigidea', 2000], ['deepthought', 2000], ['ward', 2500], ['mindspike', 3500],
  ['fester', 2000], ['miasma', 3000], ['popit', 3500], ['cactusstance', 2000], ['rightback', 2500], ['donttouch', 3500],
  ['cozyblanket', 2000], ['freshlinens', 2000], ['grouphug', 3500], ['allin', 2500], ['adrenaline', 2500], ['nottoday', 3500],
  ['tagyoureit', 2500], ['doubletime', 2000], ['sleightofpaw', 3500], ['wardrobe', 2000], ['confiscate', 3500], ['paperjam', 3000],
  ['showstopper', 6000], ['lightshow', 6000],
];
TAPES.forEach(([m, price], i) => {
  const mv = MOVES[m];
  if (!mv) throw new Error(`mixtape for unknown move ${m}`);
  list.push({ id: `tape_${m}`, name: `Mixtape ${String(i + 1).padStart(2, '0')}`, pocket: 'tapes', desc: `Teaches ${mv.name}. Play it as often as you like.`, price, move: m });
});

export const ITEMS: Record<string, ItemDef> = {};
for (const it of list) ITEMS[it.id] = it;
/** the key items that can be registered in the Bag (MENU there), so that holding MENU uses them (2026-12-10) */
export const QUICK_USE = ['retreat', 'teleporter', 'treadmill'];

export const ITEM_LIST = list;

export function item(id: string): ItemDef {
  const it = ITEMS[id];
  if (!it) throw new Error(`no item ${id}`);
  return it;
}

/** can this Nixie learn that mixtape's move? Its own style's moves, and the ones anyone can learn. */
export function tapeFits(moveId: string, style: string): boolean {
  const m = MOVES[moveId];
  return !!m && (m.style === 'any' || m.style === style);
}

/** the name shown for a mixtape in lists: "Mixtape 07 Haymaker" */
export function itemLabel(id: string): string {
  const it = item(id);
  return it.move ? `${it.name} ${MOVES[it.move]!.name}` : it.name;
}

export interface Temperament {
  name: string;
  /** stat index raised (1..5) and lowered; equal for a neutral one */
  up: number;
  down: number;
}
// index: 1 Atk, 2 Def, 3 SpA, 4 SpD, 5 Spe
export const TEMPERAMENTS: Temperament[] = [
  { name: 'Feisty', up: 1, down: 2 }, { name: 'Petty', up: 1, down: 3 }, { name: 'Hangry', up: 1, down: 4 }, { name: 'Pushy', up: 1, down: 5 },
  { name: 'Stubborn', up: 2, down: 1 }, { name: 'Guarded', up: 2, down: 3 }, { name: 'Thick-Skinned', up: 2, down: 4 }, { name: 'Couch Potato', up: 2, down: 5 },
  { name: 'Dramatic', up: 3, down: 1 }, { name: 'Smug', up: 3, down: 2 }, { name: 'Nerdy', up: 3, down: 4 }, { name: 'Dreamy', up: 3, down: 5 },
  { name: 'Zen', up: 4, down: 1 }, { name: 'Aloof', up: 4, down: 2 }, { name: 'Skeptical', up: 4, down: 3 }, { name: 'Sleepy', up: 4, down: 5 },
  { name: 'Jumpy', up: 5, down: 1 }, { name: 'Reckless', up: 5, down: 2 }, { name: 'Caffeinated', up: 5, down: 3 }, { name: 'Flaky', up: 5, down: 4 },
  { name: 'Chill', up: 1, down: 1 }, { name: 'Awkward', up: 2, down: 2 }, { name: 'Basic', up: 3, down: 3 }, { name: 'Moody', up: 4, down: 4 }, { name: 'Polite', up: 5, down: 5 },
];
