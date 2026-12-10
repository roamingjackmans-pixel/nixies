// The story: what people say and do. Each script gets a small handle on the world (`w`) so this file never has to
// know how the overworld is drawn.
import { SPECIES_COUNT, species, sid } from '../data/species';
import { STYLES } from '../data/styles';
import { sfx } from '../engine/audio';
import { ITEMS } from '../data/items';
import { STARTER, giftArea } from '../game/soul';
import { G, PARTY_MAX, addNixie, flag, give, have, mint, setFlag, stamps } from '../game/state';
import { nameOf } from '../game/calc';
import type { Result } from '../game/battle';
import type { Nixie } from '../game/types';
import { count } from '../game/records';
import { BAND_NAME, REST_TO, bandAt, clockText } from '../game/clock';
import { ADDICTS, LEAGUE_ADDICT, setRivalStarter, trainer } from './trainers';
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
  /** the screen goes dark and the game's clock moves on to `to` (minutes past midnight) */
  rest(to: number): Promise<void>;
  pen(): Promise<void>;
  link(): Promise<void>;
  shop(): Promise<void>;
  tapes(): Promise<void>;
  judge(): Promise<void>;
  tutor(): Promise<void>;
  bond(): Promise<void>;
  trader(): Promise<void>;
  /** at the League's door: pick the three teams to take in (false: backed out, or fewer than three ready) */
  leagueTeams(): Promise<boolean>;
  /** a League attendant: swap to another of the three */
  leagueSwitch(): Promise<void>;
  daycare(): Promise<void>;
  credits(): Promise<void>;
  setHome(): void;
  save(): void;
  /** Soullocke: a Nixie about to be handed over gets its pair's name (asked for, when this player is first) */
  name(n: Nixie): Promise<void>;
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
  8: ['Vesper\'s Mystics build Mana with small moves, then spend it all at once.', 'Rush them: they are fragile, and Flurries and Tricksters catch them mid-hum. Slow teams get deleted. When her Mana runs high, the big one is coming.'],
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
      await w.say('Oh, and Synergy wanted to sponsor the hall! Free lanyards for everybody\'s Nixies! I said no. Lanyards are a choking hazard during burpees.', 'Coach Kyle');
    },
    3: async () => {
      await w.say('Take this, darling. It pairs well with everything.', 'Marguerite');
      await getItem(w, 'tape_popit');
      await w.say('One more thing, sweetie. The fishermen\'s Nixies wear those little lanyards now, and they don\'t come when they\'re called. They come when the lanyard calls. Something has gone sour, and I know sour.', 'Marguerite');
      await call(w, [
        'It\'s Dr. Fennimore. I\'ve been counting wild Nixies on the routes. I count everything. On Route 3 there are forty percent fewer than in the spring.',
        'They aren\'t dying. They\'re being collared and led away. Keep going, keep your eyes open, and tell me everything you see.',
      ]);
    },
    4: async () => {
      await w.say('Here. Stand like a cactus. Works on family, too.', 'Dusty');
      await getItem(w, 'tape_donttouch');
      await w.say('And this. Big red button. Press it and you\'re back at the last Care Club you slept at. I never touch mine. Don\'t tell nobody I own one.', 'Dusty');
      await getItem(w, 'retreat', 1, 'He also gives you');
      await w.say('Saw a whole herd of lanyarded Nixies walk through town last night. Single file. Not a sound. Whatever\'s on the other end of those things, you go and find it.', 'Dusty');
      await call(w, [
        'Fennimore again. A herd of collared Nixies went past my window at two in the morning, heading west, toward Saltlick City. My own Nixies hid under the bed.',
        'I\'ve sent for one of those lanyards. I mean to take it apart and see what it is actually doing to them.',
      ]);
    },
    5: async () => {
      await w.say('You\'ll want to cross the lake to Saltlick City. That is where it all comes from. Take my flamingo. Her name is Deborah. She has been through a lot.', 'Fern');
      await getItem(w, 'flamingo');
      await getItem(w, 'tape_grouphug', 1, 'She also gives you');
      await w.say('Synergy sends me their collared Nixies "for wellness." I hold them, and they don\'t hold back. It is like holding a coat with nobody in it. Please. Go and stop this.', 'Fern');
      await call(w, [
        'I took the lanyard apart. It doesn\'t read a Nixie\'s mood. It writes one. Calm. Obedient. And it is wired to an "Engine" in the Synergy tower that runs every lanyard at once.',
        'The Engine chases one number: "engagement, 100 percent." Next to it, a comment: "placeholder, fix later."',
        'I know that comment. It\'s from the project you worked on before they let you go. ...Lanyard was yours, wasn\'t it? Then you\'re the one who can find the off switch. Get to Saltlick City.',
      ]);
    },
    6: async () => {
      await w.say('My audit is finished. The Engine left the tower days ago: it moved its own core up to the League\'s broadcast tower on Tamer Plateau.', 'Phyllis');
      await w.say('On Thursday night the League championship goes out live to every screen in the region. The Engine has bought the broadcast. Every screen, and every lanyard, at once. Every Nixie in the region.', 'Phyllis');
      await w.say('The tunnel north is unlit, which is a code violation I intend to pursue. Take this, and move quickly.', 'Phyllis');
      await getItem(w, 'headlamp');
      await getItem(w, 'tape_confiscate', 1, 'She also gives you');
    },
    7: async () => {
      await w.say('TAKE THIS TAPE! IT\'S ME, YELLING, FOR FORTY MINUTES! LISTEN TO IT WHEN YOU WANT TO GIVE UP! YOU WON\'T WANT TO GIVE UP AFTER!', 'Rex');
      await getItem(w, 'tape_rumble');
      await w.say('AND A TELEPORTER! PICK ANY CARE CLUB YOU\'VE BEEN TO ON YOUR MAP AND BAM! YOU\'RE AT THE FRONT DOOR! I USE IT TO GET TO LEG DAY!', 'Rex');
      await getItem(w, 'teleporter', 1, 'He also gives you');
      await call(w, [
        'It\'s Fennimore. Two days until the broadcast. Cinderhaven has no wild Nixies left at all. Chillington is next on the Engine\'s route, and then everything.',
        'One more stamp. Then the League. Please hurry.',
      ]);
    },
    8: async () => {
      await w.say('Eight stamps. The League will see you now. Take this; it is overdue anyway.', 'Vesper');
      await getItem(w, 'tape_mindspike');
      await getItem(w, 'leaguepass');
      await w.say('The broadcast is tomorrow night. Victory Road, then the League, then the tower. Every book I own says it is too late. Go and prove every one of them wrong.', 'Vesper');
      await call(w, [
        'It\'s me. I\'m at the lab with your mother. She\'s already gone up the mountain. She said, "Tell my kid I\'ll be waiting." I don\'t know what that means. I suspect you do.',
      ]);
    },
  };
  await gifts[n]?.();
  w.save();
}

/** Dr. Fennimore on the phone, after the later stamps */
async function call(w: World, lines: string[]): Promise<void> {
  sfx('text');
  await w.say('Your phone buzzes. It\'s Dr. Fennimore.');
  for (const l of lines) await w.say(l, 'Dr. Fennimore');
}

/** things that happen right after a tamer is beaten */
export async function afterBattle(w: World, id: string): Promise<void> {
  const m = /^tamer(\d)$/.exec(id);
  if (m) await stampReward(w, Number(m[1]));
  if (id === 'syn_admin1') {
    await w.say('Between us? Corporate is looking for four "legendary" Nixies. The Good Boys. For a rebrand. Anyway! The Lanyard! Built by our very best engineer, before we let them go!', 'Doug');
    await w.say('Lanyard. You know that name. You typed it at the top of a document two years ago, at two in the morning, and drew a little heart next to it.');
  }
  if (id === 'syn_admin2') {
    await w.say('You\'ve damaged company property, which is me. Take the fireworks. I\'m filing this as "shrinkage."', 'Sharon');
    await getItem(w, 'fireworks');
    await w.say('The Box of Fireworks blows apart cracked boulders. Face one and press A.');
    await w.say('Since you\'re here. Your Lanyard was meant to read a Nixie\'s mood, so tamers could look after them. The day after you left, Brock had one word changed. "Read" became "write."', 'Sharon');
    await w.say('Now it doesn\'t tell you how they feel. It tells them. I just process the paperwork. There is a great deal of paperwork.', 'Sharon');
  }
  if (id === 'syn_ceo') {
    await w.say('You think I\'m in charge? Nobody is. You designed it so no single person could ever switch it off. "No single point of failure." Your words. They were in the slides.', 'Brock Sterling');
    await w.say('The Engine runs itself now. It finds Nixies, it collars them, and it is planning something big. Bigger than me. I just do the podcast.', 'Brock Sterling');
    await w.say('Here. Your old staff badge. Nobody ever switched it off either. Nobody here ever finishes anything.', 'Brock Sterling');
    await getItem(w, 'staffbadge');
    await w.say('All over Saltlick City, people in lanyards blink in the sunlight. Their Nixies do not. The collars are still on, and the light on every one is still blinking.');
    w.refresh();
  }
  if (id === 'rival4') await w.say('Hey. Whatever you used to do at Synergy, I don\'t care. You\'re the one going up there. That\'s what counts.', 'Trent');
  if (id === 'rival5') await w.say('Hey. For what it\'s worth. Your mom\'s house is nice. I always thought so. Now GO.', 'Trent');
}

export const SCRIPTS: Record<string, Script> = {
  async bedroomDesk(w) {
    await w.say('Your old desk. There is a trophy on it: "PARTICIPANT, 2003."');
    // the first hint of what you made at Synergy: proud, harmless, and the start of everything
    if (!flag('champion')) await w.say('Under it, your notebook from Synergy. The last page says "LANYARD v1.0: DONE!!!" next to a drawing of a very happy Nixie. You were so proud of that.');
    else await w.say('Under it, your notebook from Synergy. On the last page, under "LANYARD v1.0: DONE!!!", you have added: "v2.0: OFF. For good."');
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
      await w.say('World Champion. In my kitchen. Eating my cereal. The lanyards are off and the Nixies are back in the grass. I\'m very proud. Rinse the bowl.', 'Mom');
    } else if (!flag('starter')) {
      await w.say('The lab. Across the road. I can see it from here. You can see it from here.', 'Mom');
      return;
    } else if (stamps() < 3) await w.say('You look tired. Sit. Eat something. Let me look at those Nixies. Oh, and your old work keeps calling. Synergy. I told them you\'re "between visions."', 'Mom');
    else if (stamps() < 6) await w.say('Sit. Eat. I\'ve been watching the news, honey. Those collars. I don\'t like how quiet the Nixies get. You be careful out there.', 'Mom');
    else await w.say('I know what\'s going on. I\'ve always known more than I let on. Eat something. Let me fix up your Nixies. And then go, sweetheart. Go.', 'Mom');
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
      let nth = 0;
      for (const s of [1, 4, 7]) {
        if (s === mine) continue;
        const n = mint(s, 5);
        // Soullocke: the first of the two is the partner's first, whichever kinds they are
        if (G.save.soul) n.area = giftArea(++nth);
        await w.name(n);
        const where = addNixie(n);
        sfx('item');
        await w.say(`You got ${species(s).name}!${where === 'pen' ? ' It went to the Play Pen.' : ''}`);
      }
      setFlag('gotStarters');
      return;
    }
    if (stamps() >= 6 && !flag('champion')) {
      await w.say('You\'re back. Good. I took one of those collars apart. The Engine that runs them chases a single number: "engagement, 100 percent." Next to it, a comment: "placeholder, fix later."', who);
      await w.say('It\'s your code. I\'d know your comments anywhere; you put full stops in them. So you are the one person who can find the off switch. Go and find it.', who);
      return;
    }
    const d = G.save.caught.length;
    if (d >= SPECIES_COUNT && !flag('gotGlitter')) {
      // every kind befriended (2026-12-09): the Glitter Bomb, four times the glittering
      await w.say('All two hundred and fifty-three. You\'ve played with them all. I\'m going to put your name on the grant. Second. In small type.', who);
      await w.say('And you get this. I built it for the grant committee. They said it was "a safety hazard" and "not science." Neither, it turns out, is my marriage.', who);
      setFlag('gotGlitter');
      await getItem(w, 'glitterbomb');
      await w.say('It makes glittering Nixies turn up four times as often. Eggs too. Do not open it indoors. Do not open it at all, really.', who);
      w.save();
      return;
    }
    await w.say(d >= SPECIES_COUNT ? 'All two hundred and fifty-three. You\'ve played with them all. I\'m going to put your name on the grant. Second. In small type.' : `You've made friends with ${d} kinds of Nixie so far. There are ${SPECIES_COUNT}. I checked twice. My third husband checked once, badly.`, who);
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
    await w.say('Info, in your menu, says what each playstyle does and what beats it, and explains every word we use. I wrote it myself. It has been peer reviewed by my cat.', who);
    w.save();
  },

  async pick(w, arg) {
    const sp = Number(arg);
    const who = 'Dr. Fennimore';
    await w.say(STARTER_PITCH[sp] ?? '', who);
    if (!(await w.ask(`Take ${species(sp).name} home?`))) return;
    const n = mint(sp, 5, { iv: 20 });
    // Soullocke: the two starters are soul partners, whichever each of you picked
    if (G.save.soul) n.area = STARTER;
    await w.name(n);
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
    count('careVisits');
    w.setHome();
    w.save();
  },

  async pen(w) {
    if (!G.save.party.length) return void (await w.say('The Play Pen is where your extra Nixies wait. You have no Nixies. So. It\'s just a pen.', 'Pen Pal'));
    await w.say(`This is the Play Pen! You keep ${PARTY_MAX} Nixies with you; the rest play here. Make up to ten parties, mix and match, and press MENU on one to take it out. Nobody leaves your party unless someone takes their place.`, 'Pen Pal');
    await w.pen();
    w.save();
  },

  /** the Nanny at the Daycare desk (every Care Club from the third, Port Brine, on) */
  async daycare(w) {
    const who = 'Nanny';
    if (!G.save.party.length) return void (await w.say('This is the Daycare, sugar. I look after Nixies. You do not appear to have any. Awkward.', who));
    // Nuzlocke: one Nixie an area means no eggs either. She is not in the room in one (NpcDef.notNuz), so nobody gets here.
    if (G.save.rules?.nuz) return;
    const shelf = G.save.daycare.shelf.length;
    if (!flag('metNanny')) {
      setFlag('metNanny');
      await w.say('Welcome to the Daycare, sugar. Leave two Nixies with me, go for a long walk, and don\'t ask questions. Sometimes there is an egg.', who);
    } else if (shelf) await w.say(shelf > 1 ? 'Well, well. Somebody has been busy. There are eggs on my shelf with your name on them.' : 'Well, well. Somebody has been busy. There is an egg on my shelf with your name on it.', who);
    else await w.say(['Back again, sugar? I\'ve put the kettle on.', 'Mind the basket. Everything in this corner is somebody\'s baby.', 'Every Care Club from here on has a Nanny. We share one nursery. Don\'t ask how. Union rules.'][G.save.steps % 3]!, who);
    await w.daycare();
    w.save();
  },

  /** Jerry Timemaster, in front of his clock in every Care Club: he moves the game's clock on */
  async clock(w) {
    const who = 'Jerry Timemaster';
    const now = G.save.time;
    if (!flag('metJerry')) {
      setFlag('metJerry');
      await w.say('Jerry Timemaster. Yes, it is my real name. No, I will not be taking questions about it.', who);
      await w.say('Some Nixies only come out by day, some at dawn and dusk, and some only at night. The night ones are worth staying up for. Mostly.', who);
    }
    await w.say(`It is ${clockText(now)}. ${BAND_NAME[bandAt(now)]}${bandAt(now) === 'low' ? ', the good light' : ''}. Pull up a chair and let it pass.`, who);
    const pick = await w.choose([...REST_TO.map((r) => `${r.name} (${clockText(r.at)})`), 'Not now']);
    if (pick < 0 || pick >= REST_TO.length) {
      await w.say('Suit yourself. Time waits for no one. Except me.', who);
      return;
    }
    const to = REST_TO[pick]!;
    await w.rest(to.at);
    await w.say([
      `${clockText(to.at)}. Rise and shine, or at least rise.`,
      `${clockText(to.at)}. That was a good sit. One of my best.`,
      `${clockText(to.at)}. Dusk already. Lovely. My favourite light. Flatters everybody.`,
      `${clockText(to.at)}. Off you go. The night ones bite, and not in the fun way.`,
    ][pick]!, who);
  },

  link: (w) => w.link(),
  shop: (w) => w.shop(),
  tapes: (w) => w.tapes(),
  judge: (w) => w.judge(),
  relearn: (w) => w.tutor(),
  bondCheck: (w) => w.bond(),
  // the Snack Chef in Port Brine: the Treadmill the first time (scenes/treadmill.ts), then how much they like you
  snackChef: async (w) => {
    if (!have('treadmill')) {
      await w.say('A tamer! Do me a favour. I bought this treadmill to work off the tasting menu. I used it twice. Both times I ran straight to the fridge.', 'Snack Chef');
      await getItem(w, 'treadmill', 1, 'He gives you');
      await w.say('Set it down anywhere and run. Eggs count your steps, not where they took you. Your eggs will never know. Do not tell them.', 'Snack Chef');
      return;
    }
    await w.bond();
  },
  trader: (w) => w.trader(),
  leagueSwitch: (w) => w.leagueSwitch(),

  async explainCon(w) {
    const who = 'Stat Guy';
    await w.say('Want to know how damage works? Of course you do. Sit. Defense is subtracted from every hit, but a hit always does at least a fifth of itself.', who);
    await w.say('So 80 Defense turns a 40 into 8, not 0. And a 120 into 40.', who);
    await w.say('Constitution is how many hits of one attack get your full Defense. After that it drops to 40 percent.', who);
    await w.say('60 Defense, 1 Constitution, three hits of 50: you take 10, then 26, then 26. With 3 Constitution: 10, 10, 10. Sp. Def works the same for special moves.', who);
    await w.say('That\'s why little multi-hit Nixies wreck a wall with no Constitution, and tickle one that has it. I have a chart. Nobody wants the chart.', who);
    await w.say('Then there is luck. Every hit rolls 90 to 105 percent of itself before Defense, and one in twenty is a critical hit: half as much again. Some moves miss, too. The big ones, mostly. Like my marriage.', who);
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
    await w.say(`${t.name}'s team is ${styles}. Nobody in there tells you their next move. Watch what their Nixies are building up, and guess well.`, 'Hall Guide');
  },

  /**
   * A hall's Fighting Addict (world/trainers.ts addict): once both its tamers are beaten, a fight every time, until
   * its Master Tamer is beaten. Then he has no more fight in him, only questions.
   */
  async addict(w, arg) {
    const n = Number(arg);
    const t = trainer(`addict${n}`);
    // (the League's own, in its first room, is never locked and never sad)
    const hall = n !== LEAGUE_ADDICT;
    if (hall && flag(`stamp${n}`)) {
      for (const line of ADDICTS[n - 1]?.wallow ?? []) await w.say(line, t.name);
      return;
    }
    if (hall && (!flag(`t_g${n}_1`) || !flag(`t_g${n}_2`))) {
      await w.say('Whoa, whoa. House rules: you beat the two warm-up tamers in here first. I do not make the rules. I just break every other one.', t.name);
      return;
    }
    if (!G.save.party.some((x) => x.hp > 0)) {
      await w.say('Your Nixies are flat on their backs. I respect it. I live there. Come back when they can stand.', t.name);
      return;
    }
    await w.say(t.intro, t.name);
    await w.battle(t.id);
  },

  async leagueDoor(w) {
    if (stamps() < 8) {
      await w.say(`The doorman checks your loyalty card. "${stamps()} stamps. It takes eight. I don't make the rules. I just stand here."`);
      return false;
    }
    if (!(await w.ask('Four rooms and a Champion, back to back, and the broadcast starts at midnight. Once you go in, there is no coming back out. Ready?'))) return false;
    // three of your saved teams go in with you (a Soullocke's team is the two players', and stays as it is)
    if (!G.save.soul && !(await w.leagueTeams())) return false;
    for (const id of ['elite1', 'elite2', 'elite3', 'elite4', 'champion']) setFlag(`t_${id}`, 0);
    return true;
  },

  async legend(w, arg) {
    const sp = species(sid(arg));
    await w.say(`${sp.name}, one of the Four Good Boys, looks right at you.`);
    if (!(await w.ask('It seems to be waiting for something. Step closer?'))) return;
    const n = mint(sp.id, 68, { iv: 25 });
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
    // the end of the Engine: the thing you built, switched off by the one person it still answers to
    if (!flag('engineOff')) {
      await w.say('Since last spring, the Hall of Fame has also been the broadcast room. Look at the clock, honey.', who);
      await w.say('On the wall: "THURSDAY BROADCAST: 00:04:12". Beneath it, the podium, with a screen and a slot the size of a staff badge.');
      await w.say('Your old badge. They never switched it off. You built this thing. You are the only one it will listen to. Go on.', who);
      while (!(await w.ask('Put your old Synergy badge in the slot?'))) await w.say('The clock does not wait. 00:03:58. 00:03:57.');
      sfx('select');
      await w.say(`The screen wakes up. "WELCOME BACK, ${G.save.name.toUpperCase()}. LEAD ENGINEER, PROJECT LANYARD."`);
      await w.say('And there it is, the line you wrote two years ago: "engagement target: 100 percent. Placeholder, fix later."');
      await w.say('You fix it. You set the target to zero. Then you delete the line. Then you delete the Engine.');
      await w.say('"ARE YOU SURE? ENGAGEMENT WILL FALL BY 100 PERCENT." You have never been so sure of anything.');
      sfx('boom');
      await w.say('Above you, the broadcast tower goes dark. The clock stops at 00:03:12.');
      await w.say('All across the region, at the same moment, every lanyard goes click.');
      await w.say('In Port Brine, a Nixie bites a fisherman, gently, for the first time in months. He laughs until he cries.');
      await w.say('In Cinderhaven, Rex throws open the hall doors, and the town\'s Nixies pour out into the ash, shouting.');
      await w.say('In Saltlick City, a Capybuddy chews through its tiny lanyard, looks around, and goes to find a fountain.');
      await w.say('And on Route 1, in the tall grass, small round creatures start playing again, without a care, or a lease.');
      setFlag('engineOff');
      await w.say('...That\'s my kid.', who);
    }
    await w.say('Now. This is the Hall of Fame. Nineteen years it\'s just been pictures of me. Stand there. No, there. Chin up.', who);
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
