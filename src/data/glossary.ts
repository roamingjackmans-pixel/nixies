// The Glossary tab of Info (pause menu): what the words in the game mean. The numbers come from the rules themselves
// (src/game/battle.ts, calc.ts), so they stay right when the rules change. Shown in the small font, which has no
// apostrophes or quotation marks: tests/unit/glossary.test.ts checks every letter, and that each entry fits.
import { EV_MAX, EV_TOTAL } from '../game/calc';
import { CRIT_BASE, CRIT_MULT, EXPOSE_MULT, FOCUS_CRIT, MOMENTUM_BONUS, POISON_PER_STACK, REGEN_PCT, ROLL_HI, ROLL_LO } from '../game/battle';
import { BASKET_MAX, EGG_STEPS, SHELF_MAX } from '../game/breed';

const pct = (x: number): string => `${Math.round(x * 1000) / 10}%`;

export interface GlossaryEntry {
  word: string;
  text: string;
}

const ENTRIES: GlossaryEntry[] = [
  { word: 'HP', text: 'Hit points. When they run out, the Nixie is knocked out. Its moves stay in your deck: drawn later, they are played by whichever Nixie is out. A Care Club, or your mother, puts everyone right.' },
  { word: 'Attack', text: 'How hard physical (PHY) moves hit. A move with 60 power hits for 60% of Attack, and then the target takes off its Defense.' },
  { word: 'Defense', text: 'Taken off every physical hit. However high it is, a hit always does at least 20% of itself. See Constitution.' },
  { word: 'Sp. Atk', text: 'How hard special (SPC) moves hit. Special moves meet Sp. Def instead of Defense, which makes them good against walls.' },
  { word: 'Sp. Def', text: 'Taken off every special hit, the way Defense is for physical ones. Constitution counts for both.' },
  { word: 'Speed', text: 'When both moves have the same priority, the faster Nixie goes first.' },
  { word: 'Constitution', text: 'How many hits of one attack meet full Defense. Every hit after that meets only 40% of it. With 1, a wall crumbles to a flurry of little hits. With 3, it shrugs one off. Shown as CON.' },
  { word: 'Momentum', text: `Each stack adds ${pct(MOMENTUM_BONUS)} to all damage the Nixie deals, up to 25 stacks. Flurry moves build it. It is lost when the Nixie leaves the fight.` },
  { word: 'Mana', text: 'Built up by small Mystic moves and spent all at once by big spells. Up to 10. Lost when the Nixie leaves.' },
  { word: 'Poison', text: `At the end of each turn, ${pct(POISON_PER_STACK)} of max HP per stack, ignoring Defense. Then one stack wears off. Up to 12 stacks. Swapping out clears it.` },
  { word: 'Thorns', text: 'Hurts anything that hits this Nixie, on every hit: the first hit of an attack takes it in full, the rest half. Bad news for multi-hit moves.' },
  { word: 'Guard', text: 'A shield that soaks up damage until the end of the turn.' },
  { word: 'Dodge', text: 'Each stack makes one hit miss completely. Up to 3.' },
  { word: 'Exposed', text: `Takes ${pct(EXPOSE_MULT - 1)} more damage, for a few turns. Swapping out clears it.` },
  { word: 'Regen', text: `Heals ${REGEN_PCT}% of max HP at the end of each turn, for a few turns.` },
  { word: 'Charge', text: 'Extra power for the next attack only. Then it is used up.' },
  { word: 'Extra hits', text: 'More hits on the next multi-hit attack.' },
  { word: 'Stun', text: 'The Nixie loses its move this turn.' },
  { word: 'Endure', text: 'The Nixie cannot drop below 1 HP this turn.' },
  { word: 'Jam', text: 'Draw fewer moves next turn.' },
  { word: 'Boosts', text: 'Stats go up or down in steps, up to six each way. Each step up adds 20%. Steps down shrink a stat: four steps down is half. All of them go when the Nixie leaves the fight.' },
  { word: 'Cleanse', text: 'Removes Poison, Exposed, Jam and every stat drop from your Nixie.' },
  { word: 'Deck', text: 'Your four Nixies know five moves each: twenty moves in one deck. Each turn you draw a hand, play one, and the rest are discarded. When the deck runs out, it is shuffled again.' },
  { word: 'Hand', text: 'The moves you draw each turn, usually four. Some moves draw you more. Jam draws you fewer.' },
  { word: 'Swap', text: 'Send out another Nixie instead of playing a move. It happens before any move. The one that leaves loses every boost, drop and counter, good and bad. Its moves stay in the deck.' },
  { word: 'Priority', text: 'Some moves go first whatever the Speed. Swaps and items go before any move.' },
  { word: 'Quick', text: 'After a Quick move you play another move from the same hand, in the same turn.' },
  { word: 'Exhaust', text: 'A move that leaves the deck for the rest of the battle once it is played.' },
  { word: 'Pierce', text: 'Ignores part of the target Defense or Sp. Def.' },
  { word: 'Drain', text: 'Heals the user by part of the damage it deals.' },
  { word: 'Recoil', text: 'Hurts the user by part of the damage it deals.' },
  { word: 'PHY, SPC, UTL', text: 'Physical moves use Attack against Defense. Special moves use Sp. Atk against Sp. Def. Utility moves deal no damage: boosts, healing, shields, Poison and the like.' },
  { word: 'Playstyle', text: 'Ten styles instead of elements, one for each Nixie. The Playstyles tab says what each style does and what beats it.' },
  { word: 'Resonance', text: 'Two Nixies of the same playstyle on your team give a bonus, and all four give a bigger one. The Tamer Card tab shows what is Resonating.' },
  { word: 'Knocked out', text: 'At 0 HP a Nixie faints and you send in another. Lose all four and the local Nixies carry you back to the last Care Club.' },
  { word: 'Level', text: 'Every Nixie you knock out gives experience to each of yours still standing, even if you lose the battle later. With enough of it a Nixie goes up a level, its stats grow, and it may learn a move or evolve.' },
  { word: 'Genes', text: 'Every Nixie is born with genes in each stat, graded D, C, B, A or S. They never change. S genes make a stronger Nixie.' },
  { word: 'Effects list', text: 'In a battle, tap a Nixie name box, or press the menu button, to see everything affecting it right now: its stats, Constitution, Poison, Momentum, Guard and the rest, with turns left.' },
  { word: 'Effort', text: `Points a Nixie earns in a stat from the Nixies it beats. Every 4 points add 1 to that stat. Up to ${EV_MAX} in one stat and ${EV_TOTAL} in all.` },
  { word: 'Temperament', text: 'One of 25 moods a Nixie is born with. Most raise one stat by 10% and lower another by 10%. Five change nothing.' },
  { word: 'Bond', text: 'How much a Nixie adores you, up to 255. It grows with battles together and with treats at a Care Club, and drops when it faints. Some Nixies only evolve at 200 or more.' },
  { word: 'Evolution', text: 'Nixies grow into different creatures: at a level, with an item, when they adore you, when traded, at night, by day, or after learning a certain move. The Nixipedia hints at how.' },
  { word: 'Befriending', text: 'Wear a wild Nixie down, then offer it a Snack. A full Nixie has standards: the more worn down, poisoned or troubled it is, the likelier it says yes.' },
  { word: 'Mixtape', text: 'Teaches a Nixie a move. It never wears out.' },
  { word: 'Play Pen', text: 'Where your other Nixies wait, at every Care Club. You always keep four with you. A Nixie only leaves your party when another takes its place.' },
  { word: 'Daycare', text: `From Port Brine on, every Care Club has a Nanny who looks after two Nixies. If they share an egg group, and one is female and the other male, an egg turns up on her shelf every ${EGG_STEPS} steps or so. She keeps up to ${SHELF_MAX}.` },
  { word: 'Egg group', text: 'Every kind of Nixie is in one of ten groups: Fuzzballs, Prowlers, Herd, Big Units, Flappers, Crawlies, Scalies, Splashers, Slowpokes and Oddballs. Only two of the same group can have eggs. A Nixie summary and the Nixipedia say which. The Four Good Boys are Unique and cannot be bred.' },
  { word: 'Eggs', text: `Carry an egg and it hatches as you walk. You can carry ${BASKET_MAX}. The baby is its mother kind, in its first form, at level 1. It gets one gene from each parent, the rest are new, and it may know moves its parents know, if its mother family could ever learn them.` },
  { word: 'Breeder gear', text: 'Things the Nanny uses for as long as she holds them. Egg Cozy: eggs hatch twice as fast. Mood Lighting: eggs come twice as fast. Baby Book and Family Tree: two or three genes from each parent. Spitting Image and Carbon Copy: three or five from the parent you pick. Milkman\'s Note: no genes from either parent. Glittery Bed (the Nanny\'s gift once you are Champion): glittering eggs three times as likely.' },
  { word: 'Accuracy', text: 'How often a move lands. Most always do. The biggest can miss, and a card shows the chance when it is less than always. One roll for the whole move: a miss does nothing at all. Some moves raise your own accuracy or lower the foe. Nothing makes a Nixie harder to hit. Shown as ACC.' },
  { word: 'Critical hit', text: `Each hit has a ${CRIT_BASE}% chance to be a critical hit, worth ${Math.round((CRIT_MULT - 1) * 100)}% more after Defense. Some moves crit more often, and some never.` },
  { word: 'Damage roll', text: `Every hit rolls ${ROLL_LO}% to ${ROLL_HI}% of its damage before Defense comes off it. A card shows the even roll. The move text says the lowest and the highest.` },
  { word: 'Focus', text: `Each stack makes every hit ${FOCUS_CRIT}% likelier to be a critical hit. Up to 5. Lost when the Nixie leaves.` },
  { word: 'Braced', text: 'Takes no critical hits, for a few turns.' },
  { word: 'Time of day', text: 'The game keeps its own clock, shown top left. It runs while you walk about: a day is 48 minutes. Dawn and dusk are 5 to 9, morning and evening. Day is 9 in the morning to 5, and night 9 at night to 5. Each light brings out different Nixies. Jerry Timemaster at any Care Club lets you rest until the next one.' },
  { word: 'Stamps', text: 'One for each Master Tamer you beat. Eight get you into the World Tamer League.' },
];

/** the glossary, in alphabetical order */
export const GLOSSARY: GlossaryEntry[] = [...ENTRIES].sort((a, b) => a.word.localeCompare(b.word));
