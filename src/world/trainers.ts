// Every tamer you can battle. Route tamers are made from a zone's settings (levels, playstyle, team size) and a
// class with its own look, names and one-liners; the Master Tamers, your rival, Synergy's management and the World
// Tamer League are written out by hand.
import { SPECIES, movesAt, sid, species } from '../data/species';
import { STYLES } from '../data/styles';
import { EASIER } from '../game/ai';
import type { AiLevel } from '../game/battle';
import { Rng, hash } from '../game/rng';
import { G, PARTY_MAX } from '../game/state';
import type { Species, StyleId } from '../game/types';

export interface TeamSlot {
  sp: number;
  lv: number;
  moves?: string[];
}

export interface TrainerDef {
  id: string;
  name: string;
  cls: string;
  look: string;
  team: TeamSlot[];
  intro: string;
  outro: string;
  /** said if you talk to them again */
  after: string;
  money: number;
  ai: AiLevel;
  hand: number;
  boss?: boolean;
  /** individual and effort values of their Nixies */
  iv: number;
  ev: number;
  tune?: 'battle' | 'tamer' | 'synergy' | 'league';
}

interface ClassDef {
  cls: string;
  look: string;
  names: string[];
  pay: number;
  /** [intro, outro, after] */
  lines: [string, string, string][];
}

const CLASSES: Record<string, ClassDef> = {
  kid: {
    cls: 'Unsupervised Child', look: 'kid', pay: 12, names: ['Tyler', 'Braxton', 'Kayden', 'Milo', 'Jaxon', 'Hunter', 'Cody', 'Liam'],
    lines: [
      ['My mom said I can stay out until the streetlights come on!', 'I\'m telling my mom.', 'The streetlights are a suggestion.'],
      ['I have a Nixie and no bedtime!', 'I have a bedtime now. I can feel it.', 'Do you have any snacks? For me, not the Nixies.'],
      ['You look old! Are you thirty?', 'Old people are strong...', 'My dad says his back hurts too.'],
      ['I ate a whole bag of sugar. FIGHT ME.', 'I need to lie down in the grass.', 'Everything is spinning. It is great.'],
    ],
  },
  girl: {
    cls: 'Unsupervised Child', look: 'girl', pay: 12, names: ['Mckenzie', 'Harper', 'Avery', 'Paisley', 'Zoe', 'Luna', 'Piper'],
    lines: [
      ['I named all of mine after my teachers. The mean ones.', 'Mrs. Halloway never loses in real life.', 'She gives homework on weekends.'],
      ['I\'m running away from home! Until dinner.', 'Fine. I\'m going home early.', 'It\'s taco night anyway.'],
      ['My Nixies and I have a secret handshake!', 'We need a new handshake.', 'It has eleven steps. You wouldn\'t get it.'],
    ],
  },
  jogger: {
    cls: 'Jogger', look: 'jogger', pay: 24, names: ['Brad', 'Stacy', 'Dev', 'Kira', 'Marcus', 'Jen', 'Paolo'],
    lines: [
      ['I\'ve done six miles today. Ask me about my splits!', 'I\'m going to walk it off. For six more miles.', 'Nobody ever asks about my splits.'],
      ['Can\'t stop. Heart rate. Battle while jogging in place!', 'My watch says that counted as cardio.', 'I closed all my rings. Emotionally, too.'],
      ['I run so I can eat what I want. I want to win.', 'I\'m going to eat a whole pizza about this.', 'It\'s called a recovery pizza.'],
    ],
  },
  gymbro: {
    cls: 'Gym Bro', look: 'gymbro', pay: 28, names: ['Chad', 'Brock', 'Tanner', 'Deshawn', 'Kyle', 'Vince', 'Rocco'],
    lines: [
      ['Do you even lift, bro? My Nixies lift.', 'That was my warm-up set.', 'I skipped leg day. So did they. It shows.'],
      ['We\'re on a bulk! All of us! FOREVER!', 'Time to cut, I guess.', 'Chicken and rice. Every meal. I\'m so tired.'],
      ['Spot me, then battle me!', 'You did not spot me.', 'Form is everything. I have none.'],
    ],
  },
  barista: {
    cls: 'Barista', look: 'barista', pay: 26, names: ['Juniper', 'Sage', 'Wren', 'Atlas', 'Indigo', 'Fern', 'Ezra'],
    lines: [
      ['I have a master\'s degree. Battle me before my break ends.', 'That\'ll be seven dollars for nothing.', 'I spelled your name wrong on purpose.'],
      ['One battle, extra hot, no room for mercy.', 'I\'ll remake that. I won\'t, actually.', 'We\'re out of oat milk. We\'re always out of oat milk.'],
      ['My band is playing Thursday. Also, fight me.', 'Come to the show anyway?', 'We\'re called Wet Receipt.'],
    ],
  },
  winemom: {
    cls: 'Wine Mom', look: 'winemom', pay: 40, names: ['Linda', 'Deb', 'Cheryl', 'Pam', 'Trish', 'Karen', 'Susan'],
    lines: [
      ['It\'s five o\'clock somewhere and I am already there.', 'I need a refill and a nap.', 'Book club doesn\'t read the book. That\'s not what it\'s for.'],
      ['The kids are at their father\'s. Mommy has Nixies now.', 'Don\'t tell the group chat.', 'Live, laugh, lose, apparently.'],
      ['I have a sign in my kitchen about this exact situation.', 'The sign lied.', 'It says "It\'s wine o\'clock." It is never wrong about that.'],
    ],
  },
  retiree: {
    cls: 'Retiree', look: 'retiree', pay: 36, names: ['Walter', 'Agnes', 'Herb', 'Dolores', 'Stan', 'Mabel', 'Gus'],
    lines: [
      ['I\'ve been battling since before you were a tax deduction.', 'In my day we lost with dignity. Like this.', 'I get the senior discount at the Care Club. Dale hates it.'],
      ['Sit down. This will take a while. So will the story after.', 'Now, about my hip...', 'Did I tell you about the war? There wasn\'t one. I just like the phrase.'],
      ['I walk this route every morning to feel something.', 'I felt that.', 'Tomorrow I\'ll walk it angrier.'],
    ],
  },
  hiker: {
    cls: 'Hiker Dad', look: 'hiker', pay: 30, names: ['Doug', 'Greg', 'Randy', 'Phil', 'Ted', 'Carl', 'Wayne'],
    lines: [
      ['We\'re not lost. I know exactly where we\'re not.', 'I should have asked for directions.', 'I\'ve got a map. It\'s of a different mountain.'],
      ['Hi Hungry, I\'m Dad. Now battle!', 'I walked right into that one.', 'I\'ve got forty more of those.'],
      ['These boots cost four hundred dollars. Respect them.', 'The boots are fine. I am not.', 'They\'re waterproof. I checked in a puddle. Twice.'],
    ],
  },
  goth: {
    cls: 'Goth', look: 'goth', pay: 28, names: ['Raven', 'Onyx', 'Lilith', 'Draven', 'Morticia', 'Ash', 'Nyx'],
    lines: [
      ['Nothing matters. Especially you. Battle me.', 'Defeat is the only honest thing.', 'It\'s not a phase. It\'s been a phase for twenty years.'],
      ['My Nixies and I only come out at dusk. And for sales.', 'How perfectly bleak.', 'The sun is a hate crime.'],
      ['I write poems about losing. Give me material.', 'This one will rhyme.', '"Ode to a Stranger Who Ruined My Afternoon."'],
    ],
  },
  influencer: {
    cls: 'Influencer', look: 'influencer', pay: 44, names: ['Brylee', 'Kaylynn', 'Jaxx', 'Madysen', 'Coco', 'Zayden', 'Lexi'],
    lines: [
      ['Hey guys! Today we\'re destroying a random stranger!', 'Okay, don\'t post that. DON\'T post that.', 'Like and subscribe. Please. My rent is due.'],
      ['This battle is sponsored by a mattress.', 'The mattress people are going to be so mad.', 'Use my code for ten percent off sleep.'],
      ['Smile! You\'re in my story now.', 'Deleting. Deleting. Deleting.', 'I have nine thousand followers. Eight thousand are my mom.'],
    ],
  },
  angler: {
    cls: 'Angler', look: 'angler', pay: 30, names: ['Earl', 'Bud', 'Hank', 'Otis', 'Merle', 'Cletus', 'Roy'],
    lines: [
      ['I\'m not here for the fish. I\'m here to avoid my family.', 'Guess I\'ll go home. No. No, I won\'t.', 'The fish don\'t ask me what my plans are.'],
      ['Caught one THIS big once. Nobody saw. Battle me.', 'Nobody saw that either, right?', 'It gets bigger every year. So do I.'],
      ['Shh. You\'ll scare the— oh, forget it.', 'You scared the Nixies too.', 'I\'ve been out here since Tuesday.'],
    ],
  },
  intern: {
    cls: 'Synergy Intern', look: 'intern', pay: 20, names: ['Todd', 'Becca', 'Preston', 'Ashlee', 'Dylan', 'Morgan', 'Blake'],
    lines: [
      ['I\'m not paid for this! I\'m not paid for anything!', 'Please don\'t tell my supervisor. He\'s also unpaid.', 'It\'s for the exposure. I\'m very exposed.'],
      ['Welcome to the Synergy family! You can\'t leave!', 'I\'m putting this on my resume as "conflict resolution."', 'They told me there\'d be pizza.'],
      ['Have you heard about our ground-floor opportunity?', 'The ground floor is where I live now.', 'I owe them four thousand dollars for the starter kit.'],
    ],
  },
  manager: {
    cls: 'Middle Manager', look: 'manager', pay: 48, names: ['Gary', 'Denise', 'Rick', 'Sharon', 'Dave', 'Lorraine', 'Neil'],
    lines: [
      ['Let\'s circle back to me taking your Nixies.', 'Let\'s take this offline.', 'I\'ll put a pin in my defeat.'],
      ['Per my last email: surrender.', 'I\'m going to need you to not tell corporate.', 'This could have been a meeting.'],
      ['I have a quota of crushed dreams to hit by Q4.', 'We\'ll call this a learning.', 'I haven\'t seen my family since the reorg.'],
      ['Do you have a minute to talk about leveraging your Nixies?', 'I\'m being told this is a growth opportunity.', 'My title is four words long and means nothing.'],
    ],
  },
  nerd: {
    cls: 'Spreadsheet Guy', look: 'nerd', pay: 32, names: ['Eugene', 'Milton', 'Dwight', 'Lester', 'Norman', 'Irving'],
    lines: [
      ['I calculated my win chance at 94.6 percent.', 'There was a rounding error. A large one.', 'I\'m adding a tab called "Why."'],
      ['Actually, Defense is a flat reduction capped at eighty percent.', 'Actually, that hurt.', 'I have the formulas memorized. It has not helped my social life.'],
      ['My Nixies have perfect individual values. I checked 600 of them.', 'Perfect on paper. On paper.', 'I released the other 596. They send postcards.'],
    ],
  },
  biker: {
    cls: 'Biker', look: 'biker', pay: 34, names: ['Tiny', 'Snake', 'Knuckles', 'Mad Dog', 'Sweet Pea', 'Crusher'],
    lines: [
      ['This is our stretch of road. The toll is a beating.', 'Keep the change.', 'It\'s a scooter club, technically.'],
      ['You lookin\' at my Nixie? Good. She\'s beautiful.', 'Don\'t tell the guys I cried.', 'I knit her a little helmet.'],
      ['I\'ve done time. In a timeshare. It was hell.', 'I\'ve seen worse. In Orlando.', 'Never sign anything at a free breakfast.'],
    ],
  },
  skier: {
    cls: 'Ski Instructor', look: 'skier', pay: 38, names: ['Sven', 'Anja', 'Bjorn', 'Heidi', 'Lars', 'Greta'],
    lines: [
      ['Pizza to stop, french fry to go, Nixie to WIN!', 'I have pizza\'d when I should have french fried.', 'Lessons are two hundred an hour. Losing is free.'],
      ['The lodge is closed. The bar is open. Battle me first.', 'I need a hot chocolate with something in it.', 'It\'s called an "apres." It means "instead of."'],
    ],
  },
  miner: {
    cls: 'Miner', look: 'miner', pay: 34, names: ['Dusty', 'Clem', 'Jeb', 'Zeke', 'Amos', 'Rusty'],
    lines: [
      ['Forty years down here and all I found was this attitude.', 'Should have stayed in the hole.', 'There\'s gold in these hills. Not here. Other hills.'],
      ['Watch the canary. If it stops singing, we battle.', 'The canary is fine. I am not.', 'His name is Kevin.'],
      ['I ain\'t seen daylight since the Clinton administration.', 'Is it still nice up there?', 'Who\'s president now? Don\'t tell me. Don\'t.'],
    ],
  },
  ranger: {
    cls: 'Park Ranger', look: 'ranger', pay: 34, names: ['Dana', 'Reyes', 'Brooks', 'Sierra', 'Forrest', 'Skye'],
    lines: [
      ['Do you have a permit for that face? Battle me.', 'I\'m going to let you off with a warning.', 'Please don\'t feed the tourists.'],
      ['Leave only footprints. Take only this loss.', 'You may also take the win. I guess.', 'A bear stole my truck once. He drove it well.'],
    ],
  },
  punk: {
    cls: 'Aging Punk', look: 'punk', pay: 30, names: ['Spike', 'Rat', 'Vex', 'Scab', 'Jinx', 'Moth'],
    lines: [
      ['Down with the system! After my shift at the bank.', 'The system wins again.', 'I have a 401k. Don\'t tell the band.'],
      ['My knees hurt but my spirit is LOUD.', 'Ow. My spirit.', 'The mosh pit has a waiver now.'],
    ],
  },
  swimmer: {
    cls: 'Swimmer', look: 'swimmer', pay: 28, names: ['Marina', 'Finn', 'Coral', 'Wade', 'Brooke', 'Dylan'],
    lines: [
      ['The water\'s warm. Don\'t ask why.', 'I\'m going back under.', 'I wasn\'t kidding. Don\'t ask why.'],
      ['I haven\'t touched land in three days!', 'Maybe I should. Touch land.', 'My fingers look like raisins. My soul, too.'],
    ],
  },
  chef: {
    cls: 'Line Cook', look: 'chef', pay: 34, names: ['Tony', 'Marco', 'Luis', 'Bao', 'Remy', 'Sal'],
    lines: [
      ['BEHIND! CORNER! BATTLE!', 'Eighty-six me.', 'I\'ve been awake since the dinner rush. Of last week.'],
      ['I can make anything delicious. Except my life choices.', 'Needs salt.', 'The secret ingredient is resentment.'],
    ],
  },
  monk: {
    cls: 'Wellness Coach', look: 'monk', pay: 36, names: ['Bodhi', 'River', 'Zen', 'Lotus', 'Sol', 'Om'],
    lines: [
      ['I am at peace. I will now end yours.', 'I release this loss into the universe. With difficulty.', 'Breathe in. Hold it. Hold it. You may never stop holding it.'],
      ['Your aura is beige. Let me fix that.', 'My aura is "embarrassed" now.', 'I charge by the chakra.'],
      ['Have you tried just not being stressed?', 'I am stressed.', 'Namaste away from me for a minute.'],
    ],
  },
  witch: {
    cls: 'Crystal Lady', look: 'witch', pay: 36, names: ['Moonbeam', 'Celeste', 'Willow', 'Astra', 'Selene', 'Opal'],
    lines: [
      ['Mercury is in retrograde, so this is your fault.', 'It\'s the retrograde. It\'s always the retrograde.', 'What\'s your sign? Never mind. I can tell. Ugh.'],
      ['I charged these Nixies under a full moon.', 'Must have been a waning moon. Classic me.', 'This crystal cures anxiety. It gave me anxiety to buy it.'],
    ],
  },
};

/**
 * What route tamers say about what is happening, zone by zone, as the Lanyards spread: from the coast on, more and
 * more of them talk about it instead of their usual one-liner ([intro, outro, after]). MOOD_SHARE is how many.
 */
const ZONE_MOOD: Record<number, [string, string, string][]> = {
  3: [
    ['My Nixie used to fetch. Now it stares at the sea like it\'s waiting for an email. Battle me!', 'At least you made it look at me.', 'Have you seen the little lanyards? Everyone on the docks is getting one.'],
    ['Battle me! I need to feel something that isn\'t on-brand!', 'There it is. A feeling.', 'I lost my job to a Nixie in a lanyard. It works for free.'],
    ['The fish are fine. The Nixies are weird. Let\'s go.', 'Okay. YOUR Nixies are fine.', 'People go into the Sea Cave with lanyards and come out without their Nixies.'],
  ],
  4: [
    ['Out here we don\'t trust anything with a logo on it. Fight!', 'You don\'t have a logo. Good.', 'A herd of Nixies walked through last week. In a line. Quiet. Nixies ain\'t quiet.'],
    ['I came out to the desert to get away from the Wi-Fi. It followed me.', 'Fine. You\'re not the Wi-Fi.', 'There\'s a signal out here now. There never used to be a signal.'],
    ['Lost two Nixies to the collars. Not losing a third. Come on!', 'Huh. You fight like you mean it.', 'If you find who\'s making those collars, give them a message from Grumble Gulch. Use your fists.'],
  ],
  5: [
    ['Breathe in. Breathe out. Battle.', 'My Nixie fought back. They don\'t, with the collars.', 'The wellness people say a calm Nixie is a happy Nixie. Mine wasn\'t calm. It was empty.'],
    ['I took my Nixie to the Synergy spa. Now I\'m taking it back. Battle!', 'Thank you. That helped. I think.', 'It sleeps a lot since the spa. It never used to dream. Now it doesn\'t do anything else.'],
    ['Everyone keeps saying it\'s fine. It doesn\'t feel fine. Does it feel fine to you?', 'No. It doesn\'t. Okay. Thank you.', 'The fog has been thicker since the collars came. Maybe that\'s just me.'],
  ],
  6: [
    ['Everyone in this city has a lanyard. You don\'t. Who are you?', 'Somebody who still fights. Noted.', 'My Nixie hasn\'t played in four months. It "meets targets."'],
    ['I\'m not battling for money. I\'m battling to remember what it\'s like.', 'That\'s what it\'s like. I missed it.', 'Go up the tower if you dare. People come down different.'],
    ['They say the tower hums at night, like it\'s thinking.', 'You hit like you\'ve got somewhere to be.', 'Somebody built that thing. I hope they\'re sorry.'],
  ],
  7: [
    ['There\'s not a wild Nixie left on this road. Just mine. Make it count.', 'Good. Somebody out here still can.', 'They came at night with crates of lanyards. We hid ours in the lava tubes.'],
    ['Cinderhaven doesn\'t run. Cinderhaven fights. Let\'s go!', 'Okay. You fight better than Cinderhaven.', 'If you\'re going north, hurry. The snow towns are next.'],
    ['My kid\'s Nixie walked out the door in a lanyard and kept walking. Battle me. Please.', 'Thank you. I needed that.', 'If you find whoever\'s behind it, don\'t be gentle.'],
  ],
  8: [
    ['The broadcast is in two days. Every screen, every collar, all at once. Show me you can stop it.', 'You might actually do it.', 'Go. I\'ll stay and keep the kids away from the screens.'],
    ['We\'re the last town with wild Nixies. We\'d like to stay that way.', 'Then go. Go fast.', 'The library\'s been open all night. Vesper is counting the hours.'],
    ['No small talk. The clock\'s running. Fight.', 'Good. Now keep going.', 'Snow\'s coming down. So is everything else.'],
  ],
  9: [
    ['Last line before the League. If you can\'t get past me, you can\'t get past it.', 'You can get past it.', 'Run. I mean it. Run.'],
    ['Every tamer on this road came up here to stop it. Most of us weren\'t good enough. Are you?', 'Yes. Okay. Yes, you are.', 'Tell the Champion we held the road.'],
    ['No speech. No time. Fight.', 'Go.', 'The tower lights are on. It\'s starting.'],
  ],
  10: [
    ['Hi! Have you heard about the Lanyard? It\'s like a hug that never ends!', 'I\'ll circle back!', 'It never ends. Ever. That\'s the feature.'],
    ['Our quota this quarter is everyone.', 'That\'s going to be a problem at my review.', 'The Engine doesn\'t do reviews. It just stops sending you lunch.'],
    ['I wear the lanyard AND my Nixie wears the lanyard. It keeps us focused. I haven\'t blinked since Tuesday.', 'Blinking. I\'m blinking. Is this blinking?', 'Please don\'t tell the Engine I lost.'],
    ['Synergy Solutions! We put the "you" in "unpaid"!', 'I\'ve been let go. By a Nixie. In a lanyard.', 'It\'s fine. It\'s probably fine. It\'s never fine.'],
  ],
};
const MOOD_SHARE: Record<number, number> = { 3: 0.35, 4: 0.4, 5: 0.5, 6: 0.6, 7: 0.85, 8: 0.9, 9: 1, 10: 0.6 };

const ZONE_CLASSES: Record<number, string[]> = {
  1: ['kid', 'girl', 'jogger', 'retiree'],
  2: ['gymbro', 'jogger', 'hiker', 'kid', 'ranger'],
  3: ['angler', 'swimmer', 'winemom', 'barista', 'influencer'],
  4: ['biker', 'miner', 'hiker', 'punk', 'retiree'],
  5: ['monk', 'witch', 'barista', 'winemom', 'goth'],
  6: ['nerd', 'influencer', 'chef', 'punk', 'jogger'],
  7: ['miner', 'biker', 'gymbro', 'goth', 'chef'],
  8: ['skier', 'witch', 'goth', 'retiree', 'nerd'],
  9: ['ranger', 'nerd', 'gymbro', 'witch', 'biker', 'hiker'],
  10: ['intern', 'manager'],
};

export interface ZoneConf {
  /** the playstyle most tamers here use */
  style: StyleId;
  lo: number;
  hi: number;
  /** team size range */
  min: number;
  max: number;
  ai: AiLevel;
  hand: number;
  iv: number;
  ev: number;
}

export const ZONES: Record<number, ZoneConf> = {
  1: { style: 'bulwark', lo: 4, hi: 8, min: 1, max: 2, ai: 'basic', hand: 3, iv: 6, ev: 0 },
  2: { style: 'flurry', lo: 10, hi: 14, min: 2, max: 3, ai: 'basic', hand: 3, iv: 10, ev: 0 },
  3: { style: 'venom', lo: 15, hi: 20, min: 2, max: 3, ai: 'basic', hand: 4, iv: 12, ev: 20 },
  4: { style: 'spiker', lo: 27, hi: 34, min: 2, max: 4, ai: 'smart', hand: 4, iv: 15, ev: 40 },
  5: { style: 'nurturer', lo: 30, hi: 37, min: 3, max: 4, ai: 'smart', hand: 4, iv: 18, ev: 60 },
  6: { style: 'saboteur', lo: 38, hi: 45, min: 3, max: 4, ai: 'smart', hand: 4, iv: 20, ev: 80 },
  7: { style: 'berserker', lo: 41, hi: 47, min: 3, max: 4, ai: 'smart', hand: 4, iv: 22, ev: 100 },
  8: { style: 'mystic', lo: 49, hi: 56, min: 3, max: 4, ai: 'ace', hand: 4, iv: 24, ev: 120 },
  9: { style: 'slugger', lo: 59, hi: 66, min: 4, max: 4, ai: 'ace', hand: 4, iv: 26, ev: 160 },
  // Synergy Solutions staff: Saboteurs and Tricksters, levels set per map
  10: { style: 'saboteur', lo: 12, hi: 16, min: 2, max: 3, ai: 'basic', hand: 3, iv: 10, ev: 0 },
};

/** the form of a family line a tamer would have at a level */
export function formAt(base: Species, lv: number): Species {
  let s = base;
  for (;;) {
    const e = s.evo;
    if (!e) return s;
    const need = e.how === 'level' || e.how === 'night' || e.how === 'day' ? e.lv ?? 99 : s.stages === 2 ? 26 : s.stage === 1 ? 22 : 40;
    if (lv < need) return s;
    s = species(e.to);
  }
}

const firstForms = SPECIES.filter((s) => s.stage === 1 && !s.legendary);

/**
 * Can a tamer have this family at this level? Nixies that never evolve are born with their full stats, so the strong
 * ones only turn up later (a level-5 tamer with a Hippowham would flatten a beginner).
 */
export function availableAt(base: Species, lv: number): boolean {
  if (base.stages > 1) return true;
  const total = base.base.reduce((a, b) => a + b, 0);
  return lv >= 16 + Math.max(0, total - 430) / 4;
}
const STARTERS = new Set([1, 4, 7]);

export function pickTeam(rng: Rng, style: StyleId, lo: number, hi: number, n: number, offStyle = 0.2): TeamSlot[] {
  const ok = (s: Species): boolean => !STARTERS.has(s.id) && availableAt(s, lo);
  let own = firstForms.filter((s) => s.style === style && ok(s));
  const other = firstForms.filter((s) => s.style !== style && ok(s));
  if (!own.length) own = other;
  const team: TeamSlot[] = [];
  const used = new Set<number>();
  for (let i = 0; i < n; i++) {
    const pool = rng.chance(offStyle) ? other : own;
    let base = rng.pick(pool);
    for (let t = 0; t < 6 && used.has(base.id); t++) base = rng.pick(pool);
    used.add(base.id);
    const lv = rng.range(lo, hi);
    team.push({ sp: formAt(base, lv).id, lv });
  }
  return team.sort((a, b) => a.lv - b.lv);
}

const made = new Map<string, TrainerDef>();

/**
 * Route tamers who field fewer Nixies than their zone would give them: the strongest are left at home. The team is
 * still rolled at full size first, so everything else about the tamer (name, lines, the rest of the team) stays.
 */
const TEAM_SIZE: Record<string, number> = {
  // Dolores, the first tamer on Route 4, was four strong straight out of Port Brine (owner's call, 2026-12-07)
  r4_1: 3,
};

/** a route tamer: `id` looks like "r1_3" and always gives the same person */
function routeTrainer(id: string, zone: number, levels?: [number, number], idx = 0): TrainerDef {
  const z = ZONES[zone] ?? ZONES[1]!;
  const rng = new Rng(hash(id) ^ 0x7a3e);
  const classes = ZONE_CLASSES[zone] ?? ZONE_CLASSES[1]!;
  const c = CLASSES[classes[(idx + rng.int(classes.length)) % classes.length]!]!;
  const [lo, hi] = levels ?? [z.lo, z.hi];
  const n = rng.range(z.min, z.max);
  let line = c.lines[(idx + rng.int(c.lines.length)) % c.lines.length]!;
  // talk about what is happening instead (its own random numbers, so the teams stay exactly as they were)
  const mood = ZONE_MOOD[zone];
  const say = new Rng(hash(id) ^ 0x51ab);
  if (mood && say.chance(MOOD_SHARE[zone] ?? 0)) line = mood[(idx + say.int(mood.length)) % mood.length]!;
  const team = pickTeam(rng, zone === 10 && rng.chance(0.4) ? 'trickster' : z.style, lo, hi, n).slice(0, TEAM_SIZE[id] ?? PARTY_MAX);
  const top = team[team.length - 1]!.lv;
  return {
    id, name: rng.pick(c.names), cls: c.cls, look: c.look, team, intro: line[0], outro: line[1], after: line[2],
    money: top * c.pay, ai: z.ai, hand: z.hand, iv: z.iv, ev: z.ev, tune: zone === 10 ? 'synergy' : 'battle',
  };
}

// ------------------------------------------------------------------ bosses, by hand

const T = (name: string, lv: number, moves?: string[]): TeamSlot => ({ sp: sid(name), lv, moves });

/**
 * The styles that beat the styles that beat a zone's own (STYLES beatenBy, twice over), most named first: what Trent
 * fields where he is met (owner, 2026-12-09). In a Spiker zone you bring Mystics, Venom and Sluggers, so he brings
 * Flurries, Saboteurs, Mystics and Tricksters.
 */
export function rivalStyles(zone: number): StyleId[] {
  const own = (ZONES[zone] ?? ZONES[1]!).style;
  const votes = new Map<StyleId, number>();
  for (const p of STYLES[own].beatenBy) for (const q of STYLES[p].beatenBy) votes.set(q, (votes.get(q) ?? 0) + 1);
  // (a Map keeps the order they were first named in, and the sort keeps it among equals)
  return [...votes.keys()].sort((a, b) => votes.get(b)! - votes.get(a)!);
}

/** families Trent has already fielded: every meeting is a team he has never shown you */
const rivalUsed = new Set<number>();

/**
 * Trent's team where he is met in `zone`, one Nixie at each of `levels` (lowest first): rivalStyles, the most named
 * the strongest, and families that grow up (so none is too strong for its level), none he has fielded before.
 */
function rivalTeam(id: string, zone: number, levels: number[]): TeamSlot[] {
  const styles = rivalStyles(zone);
  const rng = new Rng(hash(id) ^ 0x7e47);
  const lvs = [...levels].sort((a, b) => a - b);
  return lvs.map((lv, i) => {
    const style = styles[(lvs.length - 1 - i) % styles.length]!;
    const pool = firstForms.filter((s) => s.style === style && s.stages > 1 && !STARTERS.has(s.id) && !rivalUsed.has(s.id));
    const base = rng.pick(pool);
    rivalUsed.add(base.id);
    return { sp: formAt(base, lv).id, lv };
  });
}

function boss(id: string, name: string, cls: string, look: string, team: TeamSlot[], intro: string, outro: string, after: string, o: Partial<TrainerDef> = {}): TrainerDef {
  const top = Math.max(...team.map((t) => t.lv));
  return { id, name, cls, look, team, intro, outro, after, money: top * 100, ai: 'ace', hand: 4, boss: true, iv: 28, ev: 150, tune: 'tamer', ...o };
}

const BOSSES: TrainerDef[] = [
  // ---- the eight Master Tamers
  boss('tamer1', 'Brenda', 'Master Tamer', 'hoa', [T('Sheepish', 7), T('Gravelback', 8), T('Dillow', 9), T('Shyell', 10)],
    'I\'m Brenda, president of the Pebblebrook Homeowners Association. Your Nixies are not regulation height. Neither is your attitude.',
    'This is going in the newsletter. Under "Disappointments."',
    'I\'ve fined myself forty dollars for losing. Rules are rules.', { ai: 'smart', iv: 12, ev: 0, hand: 4 }),
  boss('tamer2', 'Coach Kyle', 'Master Tamer', 'crossfit', [T('Peckish', 16), T('Bumblebrat', 17), T('Nibblit', 17), T('Jabbit', 19)],
    'WHAT\'S UP, FAM! Coach Kyle! We don\'t do one big rep here, we do FIFTY SMALL ONES, FAST! EVERY HIT IS A REP! LET\'S GO!',
    'That... was a great set. I\'m going to go throw up in a bucket. It\'s a good thing. It means it worked.',
    'Hydrate! I\'m serious! I\'m always serious about that!', { ai: 'smart', iv: 18, ev: 40 }),
  boss('tamer3', 'Marguerite', 'Master Tamer', 'winemom', [T('Toadstool', 22), T('Venomfin', 23), T('Blightnewt', 23), T('Rattlynx', 27)],
    'Darling. Sit. I\'m Marguerite. Everyone here picks their poison, and mine is a dry white and watching things slowly fall apart.',
    'Well. That aged badly.',
    'Poison is patient, sweetie. So is whatever is putting those little collars on the fishermen\'s Nixies. I don\'t like anything, darling, but I especially don\'t like that.', { iv: 20, ev: 60 }),
  boss('tamer4', 'Dusty', 'Master Tamer', 'biker', [T('Cactitude', 28), T('Hedgehurt', 29), T('Sparkquill', 29), T('Urchitect', 35)],
    'Name\'s Dusty. Forty years I been tellin\' folks: don\'t touch. Don\'t touch the cactus. Don\'t touch the hog. They touch anyway.',
    'Huh. You touched it and lived.',
    'Hit me once, hard, and I respect you. That\'s the lesson. Here\'s the other one: anything that makes a Nixie go quiet ain\'t its friend.', { ai: 'smart', iv: 22, ev: 80 }),
  boss('tamer5', 'Fern', 'Master Tamer', 'monk', [T('Llamaste', 35), T('Brookcow', 36), T('Capybarista', 36), T('Deerest', 41)],
    'Welcome to the Fogbottom Wellness Center. I\'m Fern. Synergy offered to "partner" with us: calm, obedient Nixies, guaranteed. I said no. Let me show you what a Nixie that chose to stay looks like.',
    'I am choosing to feel grateful for this. And I am. Somebody needs to be this strong right now.',
    'Everything heals with time. Nobody mentions how much time. And they are not giving anyone any.', { iv: 24, ev: 100 }),
  boss('tamer6', 'Phyllis', 'Master Tamer', 'librarian', [T('Purrpetrator', 46), T('Coodetat', 46), T('Hexcrow', 46), T('Ratchet', 47)],
    'Phyllis. Internal Audit. I have audited Synergy Solutions every week for two years. I know what they did, and who it hurt. What I need to know is whether you can stand up to them. Sign here. Then show me.',
    'Finding: more than adequate. I will need that in triplicate. And then I will need you to go up that tower.',
    'I never raise my voice. I lower everyone else\'s numbers. Theirs are going to zero.', { iv: 26, ev: 120 }),
  boss('tamer7', 'Rex', 'Master Tamer', 'wrestler', [T('Wolvermean', 46), T('Infernodevil', 47), T('Chihuahorror', 48), T('Tantrumpet', 52)],
    'I\'M REX "THE WRECKING BALL" KOWALSKI! THIS TOWN HAS FOUR NIXIES LEFT WITHOUT A COLLAR ON, AND THEY\'RE ALL MINE! YOU WANT TO GO UP AGAINST THAT THING? YOU GO THROUGH ME FIRST!',
    'That\'s the bell. ...You\'re the real deal, kid. GO. I\'LL KEEP THE LIGHTS ON HERE.',
    'Nobody puts a collar on my Nixies. Not while I\'ve got knees. I\'ve got ONE knee. It\'ll do.', { iv: 28, ev: 150 }),
  boss('tamer8', 'Vesper', 'Master Tamer', 'goth', [T('Mothematics', 51), T('Nebulafox', 51), T('Owlchemist', 52), T('Chandelich', 58)],
    'Shh. This is a library. I am Vesper. I have read every book here, and they all end the same way: somebody builds a thing they cannot take back. I want to know whether you are a different kind of book.',
    'A twist ending. I despise those. ...Thank you.',
    'I hum, I think, and then I end the conversation. Go and end this one.', { iv: 30, ev: 200 }),

  // ---- Trent, your rival: the first time, the starter that beats yours (setRivalStarter); after that a team of four
  // that beats what you are bringing to the zone he is met in, never one he has fielded before (rivalTeam)
  boss('rival1', 'Trent', 'Rival', 'rival', [T('Dillow', 5)],
    'Well, well. If it isn\'t my favorite cautionary tale. Still living at your mom\'s? I picked the one that beats yours. Obviously.',
    'Beginner\'s luck. I let you have that. For your self-esteem.',
    'I\'m not mad. I\'m just disappointed. In you. As usual.', { ai: 'basic', hand: 3, iv: 10, ev: 0, money: 300 }),
  boss('rival2', 'Trent', 'Rival', 'rival', rivalTeam('rival2', 2, [12, 13, 13, 14]),
    'Oh good, you made it out of the first town. I\'ve already got a sponsorship. Synergy Solutions! They gave me a lanyard. For me, not my Nixies. Yet.',
    'This doesn\'t count. I wasn\'t hydrated.', 'Do you want a lanyard? It\'s a ground-floor opportunity.', { ai: 'smart', iv: 16, ev: 20 }),
  boss('rival3', 'Trent', 'Rival', 'rival', rivalTeam('rival3', 4, [32, 33, 33, 35]),
    'You again. I\'m doing great, by the way. I have a podcast now. Four listeners. Three are me.',
    'I\'m going to talk about this on the show. Unfavorably.', 'Episode nine: "People Who Peaked After High School." Also, Synergy wants my Nixies to wear the merch. The merch is a collar. That\'s normal, right? Right?', { iv: 22, ev: 60 }),
  boss('rival4', 'Trent', 'Rival', 'rival', rivalTeam('rival4', 7, [40, 41, 41, 43]),
    'Synergy made me Regional Vice President. They put a Lanyard on my oldest Nixie. He stopped being him. I cut it off with kitchen scissors at three in the morning, and he bit me, and I cried. I need to hit something that isn\'t me. Come on.',
    'Yeah. You\'re the one who can fix this. I hate that. I\'m so glad it\'s you.', 'I\'m going back down to Saltlick. Somebody has to cut lanyards off. I have scissors now. I have a lot of scissors.', { iv: 26, ev: 100 }),
  boss('rival5', 'Trent', 'Rival', 'rival', rivalTeam('rival5', 9, [62, 64, 64, 66]),
    'Last stop before the League. I\'m not here to stop you. I\'m here to make sure you\'re ready, because nobody else is. Come on. Everything you\'ve got.',
    'You\'re ready. Go. I\'ll hold the road. Nothing in a lanyard gets past me tonight.',
    'GO! I\'ve got this! I mostly have this!', { iv: 30, ev: 220 }),

  // ---- Synergy Solutions LLC
  boss('syn_admin1', 'Doug from Sales', 'Regional Lead', 'manager', [T('Squabble', 12), T('Ingrat', 13), T('Rascoon', 14)],
    'Hi there! Doug, Synergy Solutions! Quick question: is your Nixie happy? With a Synergy Lanyard, it\'ll be happy ALL THE TIME! Guaranteed! Legally!',
    'I\'m going to follow up on this by email. Forty times.', 'Did you get my emails?', { ai: 'smart', iv: 14, ev: 20, tune: 'synergy', hand: 3 }),
  boss('syn_admin2', 'Sharon from HR', 'Vice President', 'manager', [T('Motheaten', 24), T('Racketoon', 25), T('Squabble', 25), T('Weevilish', 26)],
    'Sharon, People Operations. Oh. Oh, it\'s you. I did your exit interview. You built the Lanyard, and then we let you go. I\'m afraid I\'ll have to let you go again.',
    'I\'ll be documenting this. ...Off the record? Document it too.', 'Everything you say goes in your file. Your file is very thick. Most of it is the thing you built.', { iv: 22, ev: 60, tune: 'synergy' }),
  boss('syn_admin3', 'Doug from Sales', 'Senior Regional Lead', 'manager', [T('Coodetat', 47), T('Ratchet', 48), T('Kleptocoon', 49), T('Droughtwing', 49)],
    'It\'s Doug! From before! I got promoted! I haven\'t slept! The Engine sends me new quotas at four in the morning! It KNOWS when I\'m asleep! THE NUMBERS HAVE TO GO UP!',
    'The numbers went down. Oh no. It\'s going to notice. It notices everything.', 'I\'m going to open a little bakery. Somewhere far away. Somewhere with no Wi-Fi.', { iv: 26, ev: 120, tune: 'synergy' }),
  boss('syn_ceo', 'Brock Sterling', 'Chief Vision Officer', 'ceo', [T('Catastrophe', 44), T('Mirrorcuttle', 44), T('Corvillain', 45), T('Bureaucrat', 46)],
    'Brock Sterling. Founder. Visionary. Your old boss, technically. You built my favorite product: every Nixie a brand ambassador, every ambassador on a Lanyard, every Lanyard on the Engine. All I did was change one word. "Read," to "write."',
    'Fine. FINE. You win. You are also far too late.', 'It isn\'t here any more. It hasn\'t needed me for months. Nobody needs me. Do you know how that feels? ...Right. You do.', { iv: 30, ev: 200, tune: 'synergy' }),

  // ---- the World Tamer League
  boss('elite1', 'Coach Ruth', 'League Four', 'elite1', [T('Kangaruin', 61), T('Seismobison', 61), T('Haymoose', 62), T('Unbearable', 64)],
    'Ruth. Forty years coaching boxing. One piece of advice, and I give it to everyone: don\'t get hit. Tonight, don\'t you dare get hit. That thing in the tower doesn\'t give second rounds.',
    'Good. You hit back. Most don\'t. Keep hitting back.', 'One clean punch. That\'s all it ever takes. Go on. The next room\'s worse, and the clock\'s running.', { tune: 'league', iv: 31, ev: 252 }),
  boss('elite2', 'The Amazing Gary', 'League Four', 'elite2', [T('Acrobat', 57), T('Umbralynx', 57), T('Mocktopus', 59), T('Kleptocoon', 65)],
    'Ladies and gentlemen! Pick a card! Any card! ...No. Not tonight. Every screen in the region is about to go wrong. So here\'s my last trick: I make you strong enough to stop it.',
    'And for my final trick: I step aside. Go.', 'A magician never reveals his secrets. Here\'s one anyway: you can do this.', { tune: 'league', iv: 31, ev: 252 }),
  boss('elite3', 'Pat and Pat', 'League Four', 'elite3', [T('Bufoon', 58), T('Sunthorn', 58), T('Scourgefin', 60), T('Cactastrophe', 65)],
    'We\'re Pat and Pat, Pest Control. Thirty years getting things out of walls that don\'t want to leave. Tonight that\'s the Engine. Show us you\'re the right tool for the job.',
    'You\'ll do. We\'ll send Synergy the invoice.', 'Zero repeat customers in thirty years. Let\'s make it zero repeat Engines.', { tune: 'league', iv: 31, ev: 252 }),
  boss('elite4', 'Lester Lease', 'League Four', 'elite4', [T('Cragodon', 64), T('Capybarista', 64), T('Escargoliath', 65), T('Boulderdash', 66)],
    'I own this room. I own the last three rooms. And last spring I sold the naming rights to the whole League to Synergy Solutions, for a great deal of money. That broadcast tower is mine. What runs in it now is not. Beat me and I\'ll unlock the door.',
    'You\'ll be hearing from my lawyer. He\'s also me. ...Go. Fix what I let in.', 'Rent\'s going up. It\'s always going up. That\'s my whole thing. But not like this. Never like this.', { tune: 'league', iv: 31, ev: 252 }),
  boss('champion', 'Mom', 'World Champion', 'champion', [T('Motherclucker', 61), T('Solaceswan', 61), T('Bureaucrat', 62), T('Mantislam', 67)],
    'Hi, honey. Surprised? Nineteen years I\'ve held this title, and for the last two I\'ve kept that thing out of our valley with four Nixies and a very firm voice. I can\'t stop it. It doesn\'t answer to me. It answers to whoever built it. So show me you\'re ready.',
    'Oh, sweetheart. Look at you. ...The broadcast room is through the back. Go and turn it off. And then you\'re doing the dishes.',
    'I\'m so proud of you. Go. I\'m right behind you.', { tune: 'league', iv: 28, ev: 200, money: 20000 }),
];

for (const b of BOSSES) made.set(b.id, b);

/** zone and level overrides for generated tamers on a map, registered by the world when it lists them */
const routeInfo = new Map<string, { zone: number; levels?: [number, number]; idx: number }>();
export function registerTrainers(ids: string[], zone: number, levels?: [number, number]): string[] {
  ids.forEach((id, idx) => routeInfo.set(id, { zone, levels, idx }));
  return ids;
}

/** a tamer as written, before any challenge rule */
export function baseTrainer(id: string): TrainerDef {
  if (addictOf(id)) return addict(addictOf(id));
  let t = made.get(id);
  if (t) return t;
  const info = routeInfo.get(id);
  t = routeTrainer(id, info?.zone ?? 1, info?.levels, info?.idx ?? 0);
  made.set(id, t);
  return t;
}

// ------------------------------------------------------------------ the Fighting Addicts

/**
 * One just inside the door of every Master Tamer's hall (2026-12-09; by the door and first since 2026-12-12): he is
 * the hall's first fight, before its two tamers, and again, and again. His four are always the hall's playstyle, at the level of your strongest Nixie
 * still standing in the party minus two (never under 1), whatever the difficulty, so he is for earning coins and for
 * trying out a weaker team against that style. He pays half what one of the hall's tamers does. Once the hall's Master
 * Tamer is beaten he fights no more: he wallows (`wallow`, the owner's call). Made fresh every time
 * he is asked for (trainer() never keeps a copy): his team follows yours.
 */
export const ADDICTS: readonly { name: string; intro: string; outro: string; wallow: string[] }[] = [
  { name: 'Carl', intro: 'Oh thank god, a challenger. I have been standing in this corner since Tuesday. Brenda will not fight me any more. She got a restraining order. It is very well laminated.', outro: 'Again. Again! Just one more. I can quit any time I want.', wallow: ["Brenda lost. BRENDA lost. To you. Then what was I training for? Then what was any of it for?","I fought eleven thousand battles in this corner. I counted. I thought counting meant something. Leave me with the carpet."] },
  { name: 'Dennis', intro: 'You look warmed up. I am ALWAYS warmed up. I have not cooled down since 2019. My doctor is concerned. My doctor is also a Nixie.', outro: 'Good set. Good set! Same time in five minutes?', wallow: ["Coach Kyle... lost? He said winning was a lifestyle. I bought the lifestyle. Monthly. I cannot cancel it.","I have not cooled down since 2019 and now I do not know why I was warm. I am going to sit here and get cold."] },
  { name: 'Lyle', intro: 'Marguerite cut me off. Not from the wine. From the battles. Pour me one, friend. A battle. I am not well.', outro: 'That one went straight to my head. Another, please. I will hold my own hair back.', wallow: ["Marguerite lost. She poured herself a glass and stared at it for an hour. I have been staring at her staring. We are all just staring, aren't we?","No more battles. I am sober from them now. It is horrible. Everything is so loud."] },
  { name: 'Barry', intro: 'You ever lose so many times it starts to feel like winning? No? Let me show you how it is done. From either side.', outro: 'Ow. Beautiful. Ow. Go again?', wallow: ["Dusty went down. Dusty. The man is a canyon. If a canyon can lose, what am I? A ditch. A ditch with a Nixie.","I lost so much it felt like winning. Now nobody here wins, and it does not feel like anything."] },
  { name: 'Rodney', intro: 'Fern says I need to find inner peace. I looked. It was not in there. A battle was in there, though. Let us have it.', outro: 'Namaste. Now nama-STAY. One more.', wallow: ["Fern lost, and she just smiled and said, \"Good.\" GOOD? I have been searching for inner peace and she had it the whole time and was fine losing it?","I meditated on it. Nothing came up. There is nothing in there. There never was. Namaste, I guess."] },
  { name: 'Clint', intro: 'Phyllis fined me for loitering. I paid it in battles. She stopped accepting. Fight me. Off the books.', outro: 'Filed under "again." Do not tell Audit.', wallow: ["Phyllis lost. She filed it. Form 9: Defeat, Acknowledgement Of. She did not even sigh. I sighed for her. It did not help.","If the auditor can be audited, who audits me? Nobody. I am unaudited. I am just a man in a corner."] },
  { name: 'Wendell', intro: 'Rex taught me to never stay down. Nobody taught me when to stop getting up. FIGHT!', outro: 'I am fine. I am FINE. My legs are just resting on their own. Again!', wallow: ["Rex lost and he CRIED and then he HUGGED you. You do not hug the person who beat you. That breaks everything I know.","I always got back up. Up to what, though? Where was up? I am going to lie here and think about up."] },
  { name: 'Ziggy', intro: 'Vesper read my fortune. It said "battle." Every card. Every single card. Even the one that said "rest." It was upside down.', outro: 'The stars say we go again. I am the stars. We go again.', wallow: ["Vesper lost. The cards did not say she would lose. The cards have never been wrong. So the cards were wrong. So nothing is written.","If nothing is written, I can do anything. I do not want to do anything. I want my cards back."] },
  { name: 'Gordo', intro: 'Welcome to the League! I am not IN the League. I am in the League\'s first room. They let me stay because I scare the cleaners. One more before the big one? Or nine?', outro: 'Warm-up done. Mine, I mean. Yours too. Again!', wallow: [] },
];

/** the League's own Fighting Addict, in its first room (2026-12-09): always fights, never wallows */
export const LEAGUE_ADDICT = 9;

/** the first playstyle (in the Info order) that nobody in the League fields: the League Addict's */
export function leagueFreeStyle(): StyleId {
  const used = new Set(['elite1', 'elite2', 'elite3', 'elite4', 'champion'].flatMap((id) => baseTrainer(id).team.map((t) => species(t.sp).style)));
  return (Object.keys(STYLES) as StyleId[]).find((st) => !used.has(st)) ?? 'flurry';
}

/** the hall of Master Tamer n's Fighting Addict (n 9: the League's), as a tamer at the level he is right now */
export function addict(n: number): TrainerDef {
  const a = ADDICTS[n - 1] ?? ADDICTS[0]!;
  const z = n === LEAGUE_ADDICT ? { ...ZONES[9]!, style: leagueFreeStyle() } : ZONES[n] ?? ZONES[1]!;
  // your strongest Nixie still in it (the dead of a Nuzlocke do not count), minus two; never above two under his hall's
  // Master Tamer's strongest in this difficulty, four under in Hardcore (2026-12-13, owner; Gordo, in the League, the
  // Champion's)
  const best = Math.max(0, ...G.save.party.filter((x) => !x.dead).map((x) => x.lv));
  const top = Math.max(...trainer(n === LEAGUE_ADDICT ? 'champion' : `tamer${n}`).team.map((m) => m.lv));
  const lv = Math.max(1, Math.min(top - (G.save.rules?.hard ? 4 : 2), best - 2));
  // the same four families every time (they grow up as he does): ones that evolve, so none is too strong to be his
  const rng = new Rng(hash(`addict${n}`));
  const pool = firstForms.filter((s) => s.style === z.style && s.stages > 1 && !STARTERS.has(s.id));
  const picked: Species[] = [];
  while (picked.length < PARTY_MAX && pool.length) picked.push(pool.splice(rng.int(pool.length), 1)[0]!);
  const team = picked.map((s) => ({ sp: formAt(s, lv).id, lv }));
  // half of what one of the hall's two tamers pays (the League has none: half of a Route 9 tamer's)
  const pay = n === LEAGUE_ADDICT ? ['r9_1', 'r9_2', 'r9_3', 'r9_4', 'r9_5', 'r9_6'] : [`g${n}_1`, `g${n}_2`];
  const money = Math.max(1, Math.round(pay.reduce((sum, id) => sum + baseTrainer(id).money, 0) / pay.length / 2));
  return {
    id: `addict${n}`, name: a.name, cls: 'Fighting Addict', look: `addict${n}`, team, intro: a.intro, outro: a.outro, after: a.outro,
    money, ai: z.ai, hand: z.hand, iv: z.iv, ev: z.ev, tune: 'battle',
  };
}
const addictOf = (id: string): number => (/^addict[1-9]$/.test(id) ? Number(id.slice(6)) : 0);

/**
 * The Level cap each Master Tamer sets (its strongest Nixie), and the World Tamer League's (the Champion's, for all
 * five fights), in each difficulty: Cakewalk, Normy, Hardcore. The owner's numbers (2026-12-04). Normy is how levels
 * are written, here and in world/maps.ts: each zone's wild Nixies and tamers sit below its Master Tamer, and the eight
 * and the Champion are written at exactly these. Cakewalk and Hardcore are made from Normy along the line through
 * these points (levelIn), so each Master Tamer lands on its own cap there too.
 */
export const CAPS: readonly (readonly [id: string, cake: number, normy: number, hard: number])[] = [
  ['tamer1', 9, 10, 11],
  ['tamer2', 16, 19, 21],
  ['tamer3', 23, 27, 30],
  ['tamer4', 30, 35, 38],
  ['tamer5', 36, 41, 45],
  ['tamer6', 42, 47, 51],
  ['tamer7', 47, 52, 57],
  ['tamer8', 52, 58, 63],
  ['champion', 60, 67, 75],
];

/** a level as written (Normy) as it is in Cakewalk (0) or Hardcore (2): along the line through CAPS, never below 2 */
export function levelIn(lv: number, d: 0 | 2): number {
  if (lv <= 2) return lv;
  const pts: [number, number][] = [[2, 2], ...CAPS.map((c): [number, number] => [c[2], c[1 + d] as number])];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    if (lv <= x1) return Math.max(2, Math.round(y0 + ((lv - x0) * (y1 - y0)) / (x1 - x0)));
  }
  const [x, y] = pts[pts.length - 1]!;
  return Math.min(100, Math.max(2, Math.round((lv * y) / x)));
}

/**
 * Hardcore (src/world/rules.ts): the same tamers, stronger and sharper. Bosses (Master Tamers, Trent, Synergy and
 * the League) are raised along CAPS (the whole team by as many levels as its best), with perfect genes, full effort
 * and the best AI; route tamers get HARD.route more levels, better genes and effort, and play one notch better. See
 * the counters simulation (HARD=1 npx vitest run --config vitest.sim.config.ts counters ->
 * docs/balance/counters-hardcore.md) for how hard each fight is.
 */
export const HARD = {
  /** bosses: genes at least this good, and this much more effort */
  bossIv: 24,
  bossEv: 60,
  /** route tamers: extra levels, better genes, more effort */
  route: 2,
  routeIv: 8,
  routeEv: 40,
};
function harden(t: TrainerDef): TrainerDef {
  const top = Math.max(...t.team.map((s) => s.lv));
  const up = t.boss ? levelIn(top, 2) - top : HARD.route;
  return {
    ...t,
    team: t.team.map((s) => ({ ...s, lv: Math.min(100, s.lv + up) })),
    iv: Math.min(31, t.boss ? Math.max(t.iv, HARD.bossIv) : t.iv + HARD.routeIv),
    ev: Math.min(252, t.ev + (t.boss ? HARD.bossEv : HARD.routeEv)),
    ai: t.boss ? 'ace' : t.ai === 'basic' ? 'smart' : 'ace',
  };
}
const hardMade = new Map<string, TrainerDef>();

/**
 * Cakewalk (Rules.easy), the easiest of the three difficulties: every foe, wild or a tamer's, is met lower, along
 * CAPS (levelIn: each Master Tamer at its Cakewalk cap, and everything else in step), plays one notch sloppier
 * (game/ai.ts EASIER), and every Nixie beaten gives experience as if it were `xp` levels higher
 * (scenes/progress.ts awardBattle).
 */
export const CAKE = { xp: 5 };
export const cakewalk = (): boolean => !!G.save.rules?.easy && !G.save.rules.hard;
/** Cakewalk: the level a foe is met at */
export const lowerLevel = (lv: number): number => levelIn(lv, 0);
function soften(t: TrainerDef): TrainerDef {
  return { ...t, team: t.team.map((s) => ({ ...s, lv: lowerLevel(s.lv) })), ai: EASIER[t.ai] };
}
const softMade = new Map<string, TrainerDef>();

/** a tamer as the player meets them: made harder with Hardcore on, easier with Cakewalk */
export function trainer(id: string): TrainerDef {
  // a Fighting Addict is the same in every difficulty: his level is yours
  if (addictOf(id)) return addict(addictOf(id));
  const t = baseTrainer(id);
  const made = G.save.rules?.hard ? hardMade : cakewalk() ? softMade : null;
  if (!made) return t;
  let h = made.get(id);
  if (!h) made.set(id, (h = made === hardMade ? harden(t) : soften(t)));
  return h;
}

/** Trent picks the starter that beats yours, for the first fight (after that he fields counter teams: rivalTeam) */
export function setRivalStarter(playerStarter: number): void {
  // Hardcore and Cakewalk copies are made from these, so they are made again
  hardMade.clear();
  softMade.clear();
  // Flurry (1) loses to Bulwark (4); Bulwark loses to Mystic (7); Mystic loses to Flurry (1)
  const counter = playerStarter === 1 ? 4 : playerStarter === 4 ? 7 : 1;
  const stages: Record<string, number> = { rival1: 0 };
  for (const [id, stage] of Object.entries(stages)) {
    const t = made.get(id);
    if (!t) continue;
    const last = t.team[t.team.length - 1]!;
    last.sp = counter + stage;
    delete last.moves;
  }
}

export function bossTeams(): TrainerDef[] {
  return BOSSES.filter((b) => !b.id.startsWith('rival'));
}

export function allBossIds(): string[] {
  return BOSSES.map((b) => b.id);
}

/** the moves a tamer's Nixie knows */
export function slotMoves(s: TeamSlot): string[] {
  return s.moves ?? movesAt(species(s.sp), s.lv);
}
