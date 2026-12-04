// Who can have eggs with whom. Every family of Nixies is in exactly one of ten breeding groups (by what kind of
// creature it is, not by playstyle), and two Nixies at the Daycare make eggs when they share a group and one is
// female and the other male. The Four Good Boys are in the group Unique: one of a kind, neither sex, never bred.
// Families are named by their first form.
import type { BreedGroup } from '../game/types';

export const GROUPS: Record<BreedGroup, { name: string; blurb: string }> = {
  fuzz: { name: 'Fuzzballs', blurb: 'Small, furry, and into everything you own.' },
  prowl: { name: 'Prowlers', blurb: 'Hunters. Mostly of snacks and trouble.' },
  herd: { name: 'Herd', blurb: 'Woolly, hoofed, and happier in a crowd.' },
  big: { name: 'Big Units', blurb: 'Large. In charge. Not to be argued with.' },
  flap: { name: 'Flappers', blurb: 'Anything with wings and an opinion.' },
  crawl: { name: 'Crawlies', blurb: 'Too many legs, or none at all.' },
  scale: { name: 'Scalies', blurb: 'Cold-blooded, scaled, plated or slimy.' },
  splash: { name: 'Splashers', blurb: 'Lives in water. Judges those who do not.' },
  slow: { name: 'Slowpokes', blurb: 'In no hurry. About anything. Ever.' },
  odd: { name: 'Oddballs', blurb: 'Plants, rocks, and things that should not be alive.' },
  unique: { name: 'Unique', blurb: 'One of a kind. Cannot be bred.' },
};

/** the ten groups a Nixie can be bred in (everything but Unique) */
export const BREED_GROUPS = (Object.keys(GROUPS) as BreedGroup[]).filter((g) => g !== 'unique');

const MEMBERS: Record<Exclude<BreedGroup, 'unique'>, string[]> = {
  fuzz: ['Chipmunch', 'Nibblit', 'Jabbit', 'Cosmole', 'Hedgehug', 'Capybuddy', 'Hamgry', 'Wheeasel', 'Ingrat',
    'Duneskip', 'Bristlepup', 'Rimeburr', 'Wispferret'],
  prowl: ['Ocelattle', 'Sparkit', 'Meowlice', 'Chihuahuh', 'Wolverwhine', 'Rascoon', 'Odorable', 'Ottermatic',
    'Glimkit', 'Sootwhelp', 'Spitekit', 'Glaciersaber', 'Shadekit', 'Hazepup', 'Eclipsehyena'],
  herd: ['Lambam', 'Sheepish', 'Alpacuddle', 'Scapegoat', 'Fawnd',
    'Thunderyak', 'Oreling', 'Briarhart'],
  big: ['Knuckub', 'Joeyjab', 'Haymoose', 'Hippowham', 'Tantrumpet',
    'Rumblecalf', 'Basalthorn', 'Mosscub', 'Ashmandrill'],
  flap: ['Peepsqueak', 'Owlchemist', 'Chickpea', 'Casserowl', 'Goosebump', 'Cockadoodoom', 'Peckpocket', 'Squabble', 'Dingbat',
    'Gustlet', 'Sunflit', 'Meteorhawk', 'Lunette', 'Lumicygnet', 'Hearthdove', 'Raincrane', 'Glintfisher', 'Omenling', 'Parchick'],
  crawl: ['Larvalous', 'Tarantapper', 'Scarabble', 'Bookwurm', 'Scornpion', 'Mothball', 'Weevilish', 'Redtapeworm',
    'Zapnymph', 'Galemantis', 'Lodebeetle', 'Etchling', 'Chillspin'],
  scale: ['Dillow', 'Axolittle', 'Polliwart', 'Hisskid', 'Geckouch', 'Camoleon', 'Pangopine',
    'Cindersnap', 'Gravelback', 'Sporeling', 'Mirekomodo', 'Barblet'],
  splash: ['Piranhappy', 'Pinchkin', 'Shrimpact', 'Jellybeam', 'Huffenpuff', 'Urchild', 'Mocktopus',
    'Floepup', 'Reefwarden', 'Glowray', 'Aeonautilus', 'Reveriekoi', 'Barbfry', 'Crownstar', 'Dewcalf', 'Riptooth', 'Huelet', 'Abyssangler'],
  slow: ['Shyell', 'Sluggish', 'Tortea', 'Vaultoise', 'Sloothe', 'Purrloaf', 'Koalaby',
    'Gloamloris'],
  odd: ['Cactuddle', 'Rosebuddy', 'Burrito', 'Pebbuddy', 'Wickid'],
};

const groupByLine = new Map<string, BreedGroup>();
for (const [g, names] of Object.entries(MEMBERS) as [BreedGroup, string[]][]) {
  for (const n of names) {
    if (groupByLine.has(n)) throw new Error(`${n} is in two breeding groups`);
    groupByLine.set(n, g);
  }
}

/** the breeding group of a family (named by its first form) */
export function groupOfLine(firstForm: string, legendary = false): BreedGroup {
  if (legendary) return 'unique';
  const g = groupByLine.get(firstForm);
  if (!g) throw new Error(`${firstForm} has no breeding group`);
  return g;
}

/** every family named in a group, for tests */
export const GROUP_MEMBERS: Readonly<Record<string, readonly string[]>> = MEMBERS;

/**
 * The chance that a newly made Nixie of a family is female. Half and half unless it is listed here: the families
 * where one sex is plainly the usual one (hens, worker bees, rams, a rooster).
 */
export const FEMALE_CHANCE: Record<string, number> = {
  // nine in ten female
  Chickpea: 0.9, // Henpeck, Motherclucker
  Larvalous: 0.9, // Bumblebrat, Buzzkill: the hive is nearly all sisters
  // seven in ten female
  Wickid: 0.7, // Waxwitch
  Hisskid: 0.7, // Hisstrionic, the Drama Queen
  Joeyjab: 0.7, // it has the pouch
  Rosebuddy: 0.7,
  Casserowl: 0.7,
  // seven in ten male
  Lambam: 0.3, // Ramshackle, Batteram
  Haymoose: 0.3, // the antlers
  Knuckub: 0.3,
  Goosebump: 0.3, // Gandemonium is a gander
  Dillow: 0.3, // Armadillord
  Rascoon: 0.3, // Kleptocoon, the Kingpin
  Wolverwhine: 0.3,
  // nine in ten male
  Cockadoodoom: 0.1, // a rooster
  Sloothe: 0.1, // Slothario
  // version 1.1.0
  Lumicygnet: 0.7,
  Hearthdove: 0.7,
  Dewcalf: 0.7, // Brookcow
  Chillspin: 0.9, // Winterwidow
  Rumblecalf: 0.3, // the bull
  Lodebeetle: 0.3, // Magnestag: the horns
  Glaciersaber: 0.3,
  Briarhart: 0.1, // a hart is a stag
};

/** the chance a family's Nixies are female; null for the Four Good Boys, who are neither */
export function femaleChance(firstForm: string, legendary = false): number | null {
  return legendary ? null : (FEMALE_CHANCE[firstForm] ?? 0.5);
}
