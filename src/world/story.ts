// The story: what people say and do. Each script gets a small handle on the world (`w`) so this file never has to
// know how the overworld is drawn.
import { species, sid } from '../data/species';
import { STYLES } from '../data/styles';
import { sfx } from '../engine/audio';
import { ITEMS } from '../data/items';
import { G, PARTY_MAX, addNixie, flag, give, have, mint, setFlag, stamps } from '../game/state';
import { nameOf } from '../game/calc';
import type { Result } from '../game/battle';
import type { Nixie } from '../game/types';
import { setRivalStarter, trainer } from './trainers';
import type { NpcDef } from './types';

export interface World {
  say(text: string, who?: string): Promise<void>;
  ask(text: string, who?: string): Promise<boolean>;
  choose(options: string[]): Promise<number>;
  /** battle a tamer; true if the player won (a loss ends the script: the player wakes at a Care Club) */
  battle(trainerId: string): Promise<boolean>;
  wild(n: Nixie, legend?: boolean): Promise<Result>;
  warp(map: string): Promise<void>;
  /** step the player back the way they came */
  stepBack(): Promise<void>;
  /** people appear and vanish as flags change */
  refresh(): void;
  npc: NpcDef | null;
  mapId: string;
  heal(): Promise<void>;
  pen(): Promise<void>;
  link(): Promise<void>;
  shop(): Promise<void>;
  tapes(): Promise<void>;
  judge(): Promise<void>;
  tutor(): Promise<void>;
  bond(): Promise<void>;
  trader(): Promise<void>;
  credits(): Promise<void>;
  setHome(): void;
  save(): void;
}

type Script = (w: World, arg: string) => Promise<boolean | void>;

async function getItem(w: World, id: string, n = 1, how = 'You got'): Promise<void> {
  give(id, n);
  sfx('item');
  await w.say(`${how} ${n > 1 ? `${n} ` : 'the '}${ITEMS[id]!.name}${n > 1 ? 's' : ''}!`);
}

const STARTER_PITCH: Record<number, string> = {
  1: 'Chipmunch, the Snack Nixie. A Flurry type: lots of quick little hits that build Momentum. Great against anything with low Constitution. Terrible against walls.',
  4: 'Dillow, the Cushion Nixie. A Bulwark: it Guards, raises its Constitution, and hits with its Defense. Shrugs off little hits. Hates special attacks.',
  7: 'Axolittle, the Daydream Nixie. A Mystic: it hums to build Mana and spends it on big special attacks. Goes around Defense. Fragile if rushed.',
};

const GUIDE: Record<number, string[]> = {
  1: ['Brenda\'s Nixies are Bulwarks: high Defense, lots of Constitution, and they Guard.', 'Little hits bounce off. Special attacks use Sp. Def instead, and hers is low. Poison ignores defenses completely. One really big punch works too.'],
  2: ['Coach Kyle runs Flurries: three, four, five hits a move, building Momentum.', 'Defense crumbles after the first hit unless you have the Constitution for it. Thorns hurt them on every hit. Wall it out, or flatten them first.'],
  3: ['Marguerite\'s team poisons you and waits. Poison ignores Defense and stacks.', 'It all disappears when the poisoned Nixie swaps out. Hit hard and fast, or keep rotating.'],
  4: ['Dusty\'s Spikers grow Thorns. Every hit you land costs you. Multi-hit moves are suicide.', 'One big hit at a time. Special attackers with plenty of HP do well. So does anything that strips boosts.'],
  5: ['Fern\'s Nurturers heal, drain, and regenerate. Chip damage does nothing.', 'You need burst, or something that scales: Charge, Mana, a Berserker in a mood. Poison just gets washed out with the linens.'],
  6: ['Phyllis lowers your stats, trips your Constitution and Exposes you for 40% more damage.', 'Swapping out wipes every one of those away. So does a cleanse. Lots of little hits and plenty of healing both get through the paperwork.'],
  7: ['Rex\'s Berserkers hit hardest when they\'re hurt, and they pay HP to hit harder still.', 'Hit first and hit often while their Defense is in the gutter: Flurries, Poison, anything fast. A wall will not out-wait them, and one at ten percent HP is not safe.'],
  8: ['Vesper\'s Mystics build Mana with small moves, then spend it all at once.', 'Rush them: they are fragile, and Flurries and Tricksters catch them mid-hum. Slow teams get deleted. Watch what her next move is before you pick yours.'],
};

async function stampReward(w: World, n: number): Promise<void> {
  if (flag(`stamp${n}`)) return;
  setFlag(`stamp${n}`);
  sfx('stamp');
  await w.say(`You got stamp number ${n} on your Tamer Loyalty Card!`);
  const gifts: Record<number, () => Promise<void>> = {
    1: async () => {
      await w.say('Take this. I confiscated it from a teenager. It cuts bamboo, and hedges that are over regulation height.', 'Brenda');
      await getItem(w, 'katana');
      await getItem(w, 'tape_thickskin', 1, 'She also gives you');
    },
    2: async () => {
      await w.say('YOU EARNED THIS, FAM! It\'s a mixtape! It\'s all drum solos!', 'Coach Kyle');
      await getItem(w, 'tape_drumroll');
    },
    3: async () => {
      await w.say('Take this, darling. It pairs well with everything.', 'Marguerite');
      await getItem(w, 'tape_popit');
    },
    4: async () => {
      await w.say('Here. Stand like a cactus. Works on family, too.', 'Dusty');
      await getItem(w, 'tape_donttouch');
    },
    5: async () => {
      await w.say('You\'ll want to cross the lake to Saltlick City. Take my flamingo. Her name is Deborah. She has been through a lot.', 'Fern');
      await getItem(w, 'flamingo');
      await getItem(w, 'tape_grouphug', 1, 'She also gives you');
    },
    6: async () => {
      await w.say('The tunnel north is unlit, which is a code violation I intend to pursue. Take this.', 'Phyllis');
      await getItem(w, 'headlamp');
      await getItem(w, 'tape_confiscate', 1, 'She also gives you');
    },
    7: async () => {
      await w.say('TAKE THIS TAPE! IT\'S ME, YELLING, FOR FORTY MINUTES!', 'Rex');
      await getItem(w, 'tape_rumble');
    },
    8: async () => {
      await w.say('Eight stamps. The League will see you now. Take this; it is overdue anyway.', 'Vesper');
      await getItem(w, 'tape_mindspike');
      await getItem(w, 'leaguepass');
    },
  };
  await gifts[n]?.();
  w.save();
}

/** things that happen right after a tamer is beaten */
export async function afterBattle(w: World, id: string): Promise<void> {
  const m = /^tamer(\d)$/.exec(id);
  if (m) await stampReward(w, Number(m[1]));
  if (id === 'syn_admin1') {
    await w.say('Between us? Corporate is looking for four "legendary" Nixies. The Good Boys. For a rebrand. I just sell lavender.', 'Doug');
  }
  if (id === 'syn_admin2') {
    await w.say('You\'ve damaged company property, which is me. Take the fireworks. I\'m filing this as "shrinkage."', 'Sharon');
    await getItem(w, 'fireworks');
    await w.say('The Box of Fireworks blows apart cracked boulders. Face one and press A.');
  }
  if (id === 'syn_ceo') {
    await w.say('Fine. FINE. Synergy Solutions is dissolved. I\'m starting a podcast. It\'s also called Synergy Solutions.', 'Brock Sterling');
    await w.say('All over Saltlick City, people in lanyards blink in the sunlight and wonder what day it is.');
    await getItem(w, 'staffbadge');
    w.refresh();
  }
  if (id === 'rival5') await w.say('Hey. For what it\'s worth. Your mom\'s house is nice. I always thought so.', 'Trent');
}

export const SCRIPTS: Record<string, Script> = {
  async bedroomDesk(w) {
    await w.say('Your old desk. There is a trophy on it: "PARTICIPANT, 2003."');
    if (await w.ask('Write in your diary? (Save the game.)')) {
      w.save();
      sfx('save');
      await w.say('Dear Diary: still here.');
    }
  },

  async mom(w) {
    if (!flag('scooter')) {
      await w.say('Morning, honey. Well. Afternoon. I\'m not going to say anything about that.', 'Mom');
      await w.say('Dr. Fennimore called. She needs a field assistant. Someone "with no other commitments." I told her you were perfect.', 'Mom');
      await w.say('Her lab is just across the road. Take my scooter. Hold B to go fast. I want it back charged.', 'Mom');
      setFlag('scooter');
      await getItem(w, 'scooter', 1, 'Mom lent you');
      return;
    }
    if (flag('champion')) {
      await w.say('World Champion. In my kitchen. Eating my cereal. I\'m very proud. Rinse the bowl.', 'Mom');
    } else if (!flag('starter')) {
      await w.say('The lab. Across the road. I can see it from here. You can see it from here.', 'Mom');
      return;
    } else await w.say('You look tired. Sit. Eat something. Let me look at those Nixies.', 'Mom');
    await w.heal();
    w.setHome();
  },

  async needNixie(w) {
    if (flag('starter')) return;
    await w.say('Whoa, whoa. That grass is full of wild Nixies and you are full of nothing. Go see Dr. Fennimore first.', 'Jogger');
    await w.stepBack();
  },

  async prof(w) {
    const who = 'Dr. Fennimore';
    if (!flag('starter')) {
      await w.say('You\'re the one living at your mother\'s. Wonderful. No, truly: I need someone the world will not miss for a year.', who);
      await w.say('I study Nixies. Every tamer keeps four at a time, and their moves pool into one deck. The Nixie that\'s out plays whatever you draw.', who);
      await w.say('I have three young ones on that table. Pick one. Choose carefully; I\'m told commitment is hard for you.', who);
      return;
    }
    if (!flag('gotdex')) return void (await SCRIPTS.profKit!(w, ''));
    if (flag('champion') && !flag('gotStarters')) {
      await w.say('The Champion! I always said you\'d amount to something. I said it quietly, to nobody. Here: the other two still need a home.', who);
      const mine = flag('starter');
      for (const s of [1, 4, 7]) {
        if (s === mine) continue;
        const n = mint(s, 5);
        const where = addNixie(n);
        sfx('item');
        await w.say(`You got ${species(s).name}!${where === 'pen' ? ' It went to the Play Pen.' : ''}`);
      }
      setFlag('gotStarters');
      return;
    }
    const d = G.save.caught.length;
    await w.say(d >= 153 ? 'All one hundred and fifty-three. You\'ve played with them all. I\'m going to put your name on the grant. Second. In small type.' : `You've made friends with ${d} kinds of Nixie so far. There are 153. I checked twice. My third husband checked once, badly.`, who);
  },

  async profKit(w) {
    const who = 'Dr. Fennimore';
    await w.say('Good. Now the paperwork. This is a Nixipedia: it writes down every Nixie you meet. And these are Snacks.', who);
    setFlag('gotdex');
    await getItem(w, 'nixipedia');
    await getItem(w, 'snack', 6);
    await getItem(w, 'juicebox', 3);
    await w.say('Wear a wild one down, then offer a Snack. That\'s how you make friends. It is also how I met my second husband.', who);
    await w.say('There are eight Master Tamers out there. Each gives a stamp for your loyalty card. Eight stamps gets you into the World Tamer League.', who);
    await w.say('Every one of them plays a different style. If your team is a bad match, don\'t be a hero: catch something that isn\'t, and swap at a Care Club.', who);
    await w.say('The Playstyles page in your menu says what each style does and what beats it. I wrote it myself. It has been peer reviewed by my cat.', who);
    w.save();
  },

  async pick(w, arg) {
    const sp = Number(arg);
    const who = 'Dr. Fennimore';
    await w.say(STARTER_PITCH[sp] ?? '', who);
    if (!(await w.ask(`Take ${species(sp).name} home?`))) return;
    const n = mint(sp, 5, { iv: 20 });
    addNixie(n);
    setFlag('starter', sp);
    setRivalStarter(sp);
    sfx('caught');
    await w.say(`You got ${species(sp).name}! It looks up at you like you have your life together.`);
    w.refresh();
    await w.say('Knock knock! Dr. F! Is that... oh. Oh, no way.', 'Trent');
    await w.say('Trent Hargrove. Class president. You remember. Everyone remembers. I\'ll take the one that beats theirs, obviously.', 'Trent');
    await w.say('Trent, that\'s not how... fine. Take it. You two, outside voices, and try not to break my centrifuge.', who);
    const won = await w.battle('rival1');
    if (!won) return;
    await w.say('Whatever. I\'ve got a brand to build. Smell you later. That\'s my catchphrase now. I\'m workshopping it.', 'Trent');
    await SCRIPTS.profKit!(w, '');
  },

  async heal(w) {
    const who = 'Dale';
    const greet = ['Welcome to the Care Club! I\'m Dale.', 'Welcome to the Care Club! I\'m Dale. No relation to the other Dales.', 'Care Club! Dale. Yes, like the others. No, we haven\'t met.'][G.save.steps % 3]!;
    if (!G.save.party.length) return void (await w.say(`${greet} Come back when you have a Nixie to spoil.`, who));
    if (!(await w.ask(`${greet} Shall we feed your Nixies treats and play with them until they feel better?`, who))) return;
    await w.heal();
    w.setHome();
    w.save();
  },

  async pen(w) {
    if (!G.save.party.length) return void (await w.say('The Play Pen is where your extra Nixies wait. You have no Nixies. So. It\'s just a pen.', 'Pen Pal'));
    await w.say(`This is the Play Pen! You keep ${PARTY_MAX} Nixies with you; the rest play here. Swap any time. Nobody leaves your party unless someone takes their place.`, 'Pen Pal');
    await w.pen();
    w.save();
  },

  link: (w) => w.link(),
  shop: (w) => w.shop(),
  tapes: (w) => w.tapes(),
  judge: (w) => w.judge(),
  relearn: (w) => w.tutor(),
  bondCheck: (w) => w.bond(),
  trader: (w) => w.trader(),

  async explainCon(w) {
    const who = 'Stat Guy';
    await w.say('Want to know how damage works? Of course you do. Sit. Defense is subtracted from every hit, but a hit always does at least a fifth of itself.', who);
    await w.say('So 80 Defense turns a 40 into 8, not 0. And a 120 into 40.', who);
    await w.say('Constitution is how many hits of one attack get your full Defense. After that it drops to 40 percent.', who);
    await w.say('60 Defense, 1 Constitution, three hits of 50: you take 10, then 26, then 26. With 3 Constitution: 10, 10, 10. Sp. Def works the same for special moves.', who);
    await w.say('That\'s why little multi-hit Nixies wreck a wall with no Constitution, and tickle one that has it. I have a chart. Nobody wants the chart.', who);
  },

  async hallDoor(w, arg) {
    if (arg === '1' && G.save.party.length < PARTY_MAX) {
      await w.say(`A notice is taped to the door: "INCOMPLETE TEAMS WILL NOT BE SEEN. Four (4) Nixies required. - Brenda, President."`);
      await w.say(`You have ${G.save.party.length}. Route 1 has plenty more in the tall grass.`);
      return false;
    }
    if (arg === '6' && !flag('t_syn_ceo')) {
      await w.say('A notice on the door: "CLOSED PENDING AUDIT OF THE TOWER ACROSS THE STREET. Back when they are gone. - Phyllis."');
      return false;
    }
    return true;
  },

  async guide(w, arg) {
    const n = Number(arg);
    const t = trainer(`tamer${n}`);
    for (const line of GUIDE[n] ?? []) await w.say(line, 'Hall Guide');
    const styles = [...new Set(t.team.map((s) => STYLES[species(s.sp).style].name))].join(' and ');
    await w.say(`${t.name}'s team is ${styles}. The move a tamer is about to play shows above their Nixie. Read it before you choose.`, 'Hall Guide');
  },

  async leagueDoor(w) {
    if (stamps() < 8) {
      await w.say(`The doorman checks your loyalty card. "${stamps()} stamps. It takes eight. I don't make the rules. I just stand here."`);
      return false;
    }
    if (!(await w.ask('Four rooms and a Champion, back to back. Once you go in there is no coming out for snacks. Ready?'))) return false;
    for (const id of ['elite1', 'elite2', 'elite3', 'elite4', 'champion']) setFlag(`t_${id}`, 0);
    return true;
  },

  async legend(w, arg) {
    const sp = species(sid(arg));
    await w.say(`${sp.name}, one of the Four Good Boys, looks right at you.`);
    if (!(await w.ask('It seems to be waiting for something. Step closer?'))) return;
    const n = mint(sp.id, 60, { iv: 25 });
    n.ot = '';
    const r = await w.wild(n, true);
    if (r === 'caught') {
      setFlag(`got_${arg}`);
      w.refresh();
      const all = ['Melancollie', 'Dozerman', 'Hangryhound', 'Corgiggle'].every((k) => flag(`got_${k}`));
      if (all) await w.say('All Four Good Boys, together at last. Somewhere, Brock Sterling feels a chill and does not know why.');
    } else if (r === 'win') await w.say(`${sp.name} trots off, unbothered. It will be back here later.`);
  },

  async hallOfFame(w) {
    const who = 'Mom';
    await w.say('This is the Hall of Fame. Nineteen years it\'s just been pictures of me. Stand there. No, there. Chin up.', who);
    const names = G.save.party.map(nameOf).join(', ');
    await w.say(`${G.save.name}, with ${names}. World Champions.`, who);
    setFlag('champion');
    sfx('caught');
    await w.credits();
    await w.say('Now come home. Dr. Fennimore wants a word, a shady man in Saltlick City does "trips," and I hear four very good boys have been seen around.', who);
    await w.warp('home1f');
    await w.heal();
    w.setHome();
    w.save();
  },
};

/** run a script by its id ("pick:4" passes "4" as the argument); returns what the script returned */
export async function runScript(w: World, id: string): Promise<boolean | void> {
  const [name, arg] = id.split(':');
  const s = SCRIPTS[name!];
  if (!s) {
    await w.say(`(Nothing happens: ${id})`);
    return;
  }
  return s(w, arg ?? '');
}

void have;
