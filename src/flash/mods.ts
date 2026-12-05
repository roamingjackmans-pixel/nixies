// The FlashGames modifiers Nixies supports. public/flash.json is written from this list (tests check they match).
export interface FlashMod {
  id: string;
  name: string;
  text: string;
  excludes?: string[];
  weight?: number;
}

export const FLASH_MODS: FlashMod[] = [
  { id: 'paper', name: 'Paper Walls', text: 'Nobody has any Defense or Sp. Def. Everything hits for full.' },
  { id: 'bighand', name: 'Full Hand', text: 'You draw six moves a turn instead of four.', excludes: ['tinyhand'] },
  { id: 'tinyhand', name: 'Tiny Hands', text: 'You draw two moves a turn. Make them count.', excludes: ['bighand'] },
  { id: 'mono', name: 'Monoculture', text: 'Your four Nixies share one playstyle: full Resonance.', excludes: ['goodboys', 'shuffle'] },
  { id: 'goodboys', name: 'Who\'s a Good Boy', text: 'Your team is the Four Good Boys, the legendary Nixies.', excludes: ['mono', 'babies', 'shuffle'], weight: 2 },
  { id: 'babies', name: 'Babysitting', text: 'Your team is all first forms. They are eight levels higher to make up for it.', excludes: ['goodboys'] },
  { id: 'poison', name: 'Something in the Water', text: 'Every Nixie, yours and theirs, enters the fight with 5 Poison.' },
  { id: 'thorns', name: 'Prickly Day', text: 'Every Nixie enters the fight covered in Thorns.' },
  { id: 'hype', name: 'Hype Train', text: 'Your Nixies enter with 10 Momentum: +30% damage from the first hit.' },
  { id: 'lucky', name: 'Lucky Day', text: 'Every Nixie, yours and theirs, enters with 3 Focus: about one hit in three is a critical hit.' },
  { id: 'brain', name: 'Big Brain Energy', text: 'Your Nixies enter with 6 Mana to spend.' },
  { id: 'blind', name: 'No Peeking', text: 'You cannot see what the other tamer is about to play.' },
  { id: 'shuffle', name: 'Musical Chairs', text: 'You get four new random Nixies before every battle.', excludes: ['mono', 'goodboys'] },
  { id: 'swarm', name: 'Bring Your Friends', text: 'Every tamer brings four Nixies, each at 60% HP.' },
  { id: 'bossrush', name: 'Boss Rush', text: 'Every battle is a Master Tamer\'s team, or worse.', weight: 2 },
];

export function flashJson(): unknown {
  return {
    v: 1,
    id: 'nixies',
    name: 'Nixies: Play with them All!',
    tagline: 'A creature-collecting RPG where your team of four pools its moves into one deck',
    goal: 'Beat as many tamers in a row as you can before time runs out.',
    scoring: '100 per Nixie knocked out, 300 per tamer beaten plus 25 for every tamer before them, 2 per HP your team has left after each win.',
    maxScore: 1000000,
    pick: [2, 3],
    modifiers: FLASH_MODS,
  };
}
