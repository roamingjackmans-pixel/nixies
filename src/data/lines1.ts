// Family lines 1-37: the three starters, then the Flurry, Slugger, Bulwark, Mystic and Venom families.
// L(style, kit, final base stats [HP, Atk, Def, SpA, SpD, Spe], Constitution per form, catch rate, forms)
// f(name, kind, Nixipedia text, art recipe, how it evolves)
import { A, L, f, type LineDef } from './linedef';

const TRADE = { how: 'trade' as const };
const BOND = { how: 'bond' as const };
const item = (id: string): { how: 'item'; item: string } => ({ how: 'item', item: id });
const night = (lv: number): { how: 'night'; lv: number } => ({ how: 'night', lv });

export const LINES_A: LineDef[] = [
  // ---------------------------------------------------------------- the starters
  L('flurry', 'flurryA', [88, 109, 71, 49, 81, 127], [1, 1, 2], 45, [
    f('Chipmunch', 'Snack', 'Stores forty acorns in its cheeks and none for winter. Hits you five times before you finish saying its name.',
      A('chibi', ['#f09848', '#fff0d0', '#f8c8b0'], { ears: 'round', mouth: 'cat', tail: 'fluff', marks: 'belly+cheeks+stripes' }), 16),
    f('Squirmish', 'Scuffle', 'Picks fights with its own reflection and wins on points. Has opinions about your bird feeder.',
      A('quad', ['#e07830', '#f8e0b0', '#d84838'], { ears: 'tuft', snout: 'button', mouth: 'fang', tail: 'brush', marks: 'mask+belly+tufts', eyes: 'angry' }), 34),
    f('Squirrage', 'Barrage', 'A fully grown problem. Its paws move faster than regret. The scarf is not for warmth.',
      A('brute', ['#c85820', '#f8d8a0', '#c02838'], { ears: 'lynx', snout: 'button', mouth: 'fang', tail: 'twin', marks: 'mask+belly+chestfur+tufts+scar', back: 'cape', arms: 'claw', eye: '#f8c020' })),
  ], { sig: [[48, 'confetticannon']] }),
  L('bulwark', 'bulwarkA', [101, 92, 137, 46, 82, 67], [2, 3, 4], 45, [
    f('Dillow', 'Cushion', 'Half armadillo, half throw pillow. Rolls into a ball when startled, when tired, and when asked to help move.',
      A('pup', ['#d8b890', '#a08060', '#f0a0a0'], { ears: 'point', mouth: 'smile', tail: 'rat', back: 'plates', snout: 'button', marks: 'belly' }), 16),
    f('Barricadillo', 'Roadblock', 'Sits in doorways on purpose. Tamers have been late to work for six years because of one.',
      A('quad', ['#c09860', '#786858', '#f0c040'], { ears: 'point', snout: 'long', mouth: 'smile', tail: 'thick', back: 'shell', marks: 'belly+plates+bands', eyes: 'tired' }), 34),
    f('Armadillord', 'Fortress', 'Declared itself a sovereign nation. Has a crown, a moat it dug itself, and no interest in your feelings.',
      A('brute', ['#a88050', '#606878', '#f0c040'], { ears: 'horn', snout: 'long', mouth: 'tusk', tail: 'club', back: 'shell', marks: 'plates+pads+scar', top: 'crown', arms: 'claw' })),
  ], { sig: [[48, 'fortressfall']] }),
  L('mystic', 'mysticA', [92, 48, 77, 125, 98, 87], [1, 1, 1], 45, [
    f('Axolittle', 'Daydream', 'Smiles at everything, including danger. Scientists agree it is thinking about absolutely nothing.',
      A('squat', ['#f8b0c8', '#fff0f4', '#e84878'], { ears: 'fin', eyes: 'sparkle', mouth: 'smile', tail: 'fin', marks: 'belly+speckle', eye: '#4060c0' }), 16),
    f('Axolumen', 'Bright Idea', 'Stood up one day and started glowing. Now has ideas, most of them at three in the morning.',
      A('chibi', ['#e898d8', '#fff0f8', '#8868e0'], { ears: 'fin', mouth: 'smile', tail: 'fin', marks: 'belly+speckle+diamond', top: 'star', extra: 'stars', eye: '#6040c0' }), 34),
    f('Axolunar', 'Moonlit', 'Floats an inch off the ground and will not explain how. The moon follows it around. The moon seems nervous.',
      A('fae', ['#c8a8f0', '#584898', '#f8e890'], { ears: 'frill', eyes: 'big', mouth: 'smile', marks: 'hair+diamond', top: 'moon', back: 'fairy', extra: 'orbs', eye: '#f8d030' })),
  ], { sig: [[48, 'grandtheory']] }),

  // ---------------------------------------------------------------- Flurry
  L('flurry', 'flurryB', [52, 87, 40, 64, 69, 152], [1, 1, 1], 255, [
    f('Peepsqueak', 'Chirp', 'Weighs less than a text message. Compensates with volume, and with pecking.',
      A('bird', ['#f8d868', '#fff8d8', '#f89030'], { marks: 'belly+cheeks', top: 'crest', tail: 'stub', eyes: 'sparkle' }), 14),
    f('Peckish', 'Hangry Bird', 'Always a little hungry and a little rude about it. Will eat your sandwich while holding eye contact.',
      A('bird', ['#e8a838', '#fff0c0', '#e85828'], { marks: 'belly+mask', top: 'mohawk', tail: 'fan', eyes: 'angry', snout: 'beak' }), 30),
    f('Pecktacular', 'Showoff', 'Pecks eleven times a second and expects applause for each one. The plume adds nothing. It knows.',
      A('raptor', ['#d87820', '#f8e8b0', '#d83030'], { top: 'plume', marks: 'belly+ruff+mask', eye: '#f8d030' })),
  ]),
  L('flurry', 'flurryA', [58, 110, 91, 60, 52, 111], [1, 1, 1], 200, [
    f('Larvalous', 'Wriggle', 'Thinks it is fabulous. It is a grub. Nobody has the heart to tell it.',
      A('grub', ['#a8d868', '#f8f0a0', '#e85080'], { ears: 'antenna', eyes: 'sparkle', mouth: 'smile', marks: 'bands' }), 12),
    f('Bumblebrat', 'Sting', 'Refuses to make honey. Refuses to go to bed. Has stung every member of its family at least twice.',
      A('bug', ['#f8d040', '#503820', '#f8f8f8'], { ears: 'antenna', mouth: 'tongue', back: 'bugwings', marks: 'stripes', tail: 'sting', eyes: 'angry' }), 28),
    f('Buzzkill', 'Party Ender', 'Arrives uninvited, stings the host, checks the time loudly, and leaves. Parties end when it lands.',
      A('mantis', ['#e8b020', '#382818', '#d0d8e0'], { ears: 'feeler', back: 'bugwings', tail: 'sting', marks: 'stripes', eye: '#e03030' })),
  ]),
  L('flurry', 'flurryB', [88, 90, 72, 34, 58, 98], [1, 1], 255, [
    f('Nibblit', 'Crumb', 'Leaves a trail of small, even bite marks through anything you love. Especially cables.',
      A('chibi', ['#c8c0d0', '#f8f0f8', '#f8a0b8'], { ears: 'big', mouth: 'cat', tail: 'rat', marks: 'belly+whiskers' }), 20),
    f('Gnawty', 'Chew Toy', 'Has chewed through a door, a safe, and one marriage. Not sorry. Never sorry.',
      A('quad', ['#8878a0', '#e8e0f0', '#e85878'], { ears: 'big', snout: 'long', mouth: 'teeth', tail: 'rat', marks: 'belly+tufts+scar', eyes: 'angry' })),
  ]),
  L('flurry', 'flurryA', [73, 99, 52, 79, 76, 137], [1, 2], 120, [
    f('Jabbit', 'One-Two', 'Throws tiny punches at anything taller than it, which is everything. Wears the gloves to bed.',
      A('chibi', ['#f8f0e8', '#f0c8c8', '#e84050'], { ears: 'long', mouth: 'cat', tail: 'puff', marks: 'belly+socks+cheeks', eyes: 'angry' }), 26),
    f('Hareicane', 'Whirlwind', 'Seventy kicks a minute and a personal weather system. Meteorologists name it every year.',
      A('brute', ['#e8e0d8', '#88b8e0', '#3878c8'], { ears: 'long', snout: 'button', mouth: 'smirk', tail: 'puff', marks: 'belly+chestfur+socks+pads', arms: 'fist', eyes: 'fierce', age: 2, size: 1.14, extra: 'sweat' })),
  ]),
  L('flurry', 'flurryB', [73, 143, 48, 40, 47, 134], [1, 1], 150, [
    f('Piranhappy', 'Nip', 'The happiest fish in the river. It is happy because it is biting you.',
      A('fish', ['#f87868', '#f8e048', '#f8f8f8'], { eyes: 'sparkle', mouth: 'teeth', marks: 'belly' }), 24),
    f('Piranhavoc', 'Frenzy', 'One bite is a warning. The other thirty are just for fun. Travels in schools; flunked out of all of them.',
      A('fish', ['#c82838', '#404858', '#f8d030'], { mouth: 'teeth', marks: 'scar+stripes', back: 'fins' })),
  ]),
  L('flurry', 'flurryA', [65, 95, 105, 50, 80, 90], [2], 90, [
    f('Tarantapper', 'Tap Dance', 'Eight legs, eight tap shoes, no rhythm. Practices on your ceiling between two and four in the morning.',
      A('bug', ['#584060', '#c85888', '#f8d030'], { ears: 'none', marks: 'eightlegs+twotone+spots', top: 'tophat', eyes: 'big', mouth: 'smile', age: 3 })),
  ]),
  L('flurry', 'flurryB', [105, 100, 62, 60, 95, 90], [1], 75, [
    f('Ottermatic', 'Rapid Fire', 'Cracks shellfish on its belly at nine hundred rounds a minute. Holds hands while it sleeps, heavily armed.',
      A('brute', ['#8a6848', '#e8d0a8', '#58a8d8'], { ears: 'round', snout: 'button', mouth: 'cat', tail: 'thick', marks: 'belly+whiskers+tufts', arms: 'fist', eyes: 'big', age: 2, size: 1.12 })),
  ]),

  // ---------------------------------------------------------------- Slugger
  L('slugger', 'sluggerA', [142, 136, 75, 45, 72, 55], [1, 2, 2], 120, [
    f('Knuckub', 'Scrapper', 'Punches trees to feel something. The trees have started punching back.',
      A('pup', ['#b88858', '#f0d8b0', '#604028'], { ears: 'round', mouth: 'smile', tail: 'stub', snout: 'button' }), 18),
    f('Bruisin', 'Black Eye', 'A teenage bear with a grudge and a protein habit. Calls everyone "chief."',
      A('brute', ['#a07040', '#e8c898', '#d04040'], { ears: 'round', eyes: 'angry', mouth: 'fang', tail: 'stub', snout: 'button', marks: 'belly+chestfur', age: 2 }), 42),
    f('Unbearable', 'Knockout', 'Nine hundred pounds of bad attitude. Hits once. There is no second punch because there is no need.',
      A('brute', ['#705030', '#d8b080', '#c03030'], { ears: 'round', snout: 'long', mouth: 'fang', tail: 'stub', marks: 'belly+chestfur+scar+pads', arms: 'claw' })),
  ]),
  L('slugger', 'sluggerB', [74, 132, 136, 40, 57, 51], [1, 2, 2], 150, [
    f('Pinchkin', 'Pincer', 'Pinches first and apologizes never. Small enough to live in your shoe. It does.',
      A('crab', ['#f07858', '#f8a888', '#f8f8f8'], { mouth: 'smile' }), 20),
    f('Crabrawl', 'Bar Fight', 'Walks sideways into every argument. Has been thrown out of tide pools up and down the coast.',
      A('crab', ['#d85030', '#903828', '#f8d030'], { mouth: 'frown', eyes: 'angry', marks: 'spots', top: 'mohawk' }), 38),
    f('Clobster', 'Heavyweight', 'One claw for holding you still. One claw for the other part. Butter makes it furious.',
      A('brute', ['#b82820', '#681810', '#f8d030'], { ears: 'feeler', mouth: 'frown', tail: 'fan', marks: 'plates+pads', arms: 'pincer', eyes: 'angry', snout: 'none', back: 'spikes' })),
  ]),
  L('slugger', 'sluggerA', [95, 123, 80, 30, 93, 72], [1, 2, 2], 150, [
    f('Lambam', 'Headbutt', 'Fluffy, round, and already concussed. Runs at fence posts for fun.',
      A('pup', ['#f8f0e0', '#e8d8c0', '#806850'], { ears: 'flop', mouth: 'smile', tail: 'puff', back: 'wool', snout: 'button', top: 'horn' }), 18),
    f('Ramshackle', 'Wrecker', 'Has broken every gate on the farm and is working on the farmhouse. Cannot be reasoned with.',
      A('quad', ['#e0d0b8', '#806850', '#584030'], { ears: 'flop', snout: 'long', mouth: 'frown', tail: 'puff', back: 'wool', top: 'ramhorns', eyes: 'angry', marks: 'socks' }), 36),
    f('Batteram', 'Siege', 'Castles used to be built with it in mind. It took that personally and got bigger.',
      A('quad', ['#a89078', '#504038', '#f0c040'], { ears: 'none', snout: 'horn', mouth: 'frown', tail: 'club', top: 'ramhorns', marks: 'chestfur+mane+socks+scar', back: 'plates' })),
  ]),
  L('slugger', 'sluggerB', [85, 114, 66, 50, 70, 107], [1, 2], 120, [
    f('Joeyjab', 'Southpaw', 'Lives in a pouch and throws hands from inside it. Its mother is very tired.',
      A('chibi', ['#d8a868', '#f8e8c8', '#e84040'], { ears: 'long', mouth: 'smile', tail: 'thick', marks: 'belly+socks', snout: 'button' }), 28),
    f('Kangaruin', 'Demolition', 'Hops into your life, kicks it over, hops out. The tail is a third leg and a fourth problem.',
      A('drake', ['#b87840', '#f0d8a8', '#c83030'], { ears: 'long', snout: 'long', mouth: 'smirk', tail: 'thick', marks: 'belly+scar', eyes: 'fierce' })),
  ]),
  L('slugger', 'sluggerA', [69, 163, 81, 76, 63, 108], [1, 2], 90, [
    f('Shrimpact', 'Tiny Fist', 'Smallest Nixie in the bay. Punches at the speed of a gunshot. Do not tap the glass.',
      A('crab', ['#58c8b0', '#f888a8', '#f8e048'], { mouth: 'smile', tail: 'fan', marks: 'spots' }), TRADE),
    f('Mantislam', 'Shockwave', 'Sees colors you cannot and hits harder than you can imagine. Got this way by meeting new people.',
      A('mantis', ['#30a898', '#f860a0', '#f8d030'], { ears: 'feeler', arms: 'fist', tail: 'none', marks: 'spots', back: 'fins', eye: '#f8e048' })),
  ]),
  L('slugger', 'sluggerB', [110, 130, 70, 55, 95, 43], [2], 75, [
    f('Haymoose', 'Haymaker', 'Winds up for a full minute, then swings its whole head. The antlers are for after.',
      A('quad', ['#806040', '#c8a878', '#e8d8b8'], { ears: 'flop', snout: 'long', mouth: 'frown', tail: 'stub', top: 'antlers', marks: 'chestfur+socks', eyes: 'tired' })),
  ]),
  L('slugger', 'sluggerA', [150, 120, 105, 35, 80, 35], [2], 60, [
    f('Hippowham', 'Belly Bomb', 'Looks slow. Is slow. Does not matter. Yawns to show you where you are going.',
      A('brute', ['#a890b8', '#e8c8d8', '#f8f0f0'], { ears: 'round', snout: 'croc', mouth: 'tusk', tail: 'stub', marks: 'belly', arms: 'fist', eyes: 'tired' })),
  ]),

  // ---------------------------------------------------------------- Bulwark
  L('bulwark', 'bulwarkB', [85, 56, 167, 62, 111, 14], [2, 3, 5], 190, [
    f('Shyell', 'Hideaway', 'Has been about to come out of its shell since spring. Maybe tomorrow. Probably not.',
      A('snail', ['#f0d0a0', '#b080d0', '#f8f8f8'], { eyes: 'dot', mouth: 'smile' }), 22),
    f('Shellter', 'Safe Room', 'Added a second lock. Takes eleven days to cross a road and feels good about its choices.',
      A('snail', ['#d8b078', '#7858b0', '#f8d030'], { eyes: 'tired', mouth: 'frown', back: 'spikes' }), 50),
    f('Escargoliath', 'Slow Giant', 'It took fifty levels to get here and it will take you fifty turns to get through it. Bring a book.',
      A('golem', ['#b89868', '#584080', '#f8d030'], { eyes: 'tired', mouth: 'frown', marks: 'cracks+core', back: 'shell', top: 'spikes', ears: 'antenna' })),
  ]),
  L('bulwark', 'bulwarkA', [116, 132, 156, 36, 52, 45], [2, 3, 4], 190, [
    f('Pebbuddy', 'Pet Rock', 'A rock that loves you. That is the whole thing. It is somehow enough.',
      A('blob', ['#b0b0b8', '#787880', '#58d0f0'], { eyes: 'sparkle', mouth: 'smile', marks: 'feet+arms+speckle' }), 24),
    f('Cobblestoned', 'Mellow', 'Extremely relaxed. Has not moved since a festival three summers ago. Snacks constantly.',
      A('golem', ['#989aa0', '#686a70', '#78c858'], { eyes: 'tired', mouth: 'smile', marks: 'cracks+moss', age: 2 }), TRADE),
    f('Boulderdash', 'Avalanche', 'Everything it says is nonsense and everything it lands on is flat. Travel broadened it.',
      A('golem', ['#787c88', '#484c58', '#f87820'], { eyes: 'angry', mouth: 'frown', marks: 'cracks+core+moss', back: 'crystals', top: 'spikes' })),
  ]),
  L('bulwark', 'bulwarkB', [96, 46, 107, 113, 139, 29], [2, 3], 120, [
    f('Tortea', 'Steeped', 'A tortoise with a teacup for a shell. Always warm. Offended by coffee.',
      A('squat', ['#a8c878', '#f8f8f0', '#5888c8'], { eyes: 'happy', mouth: 'smile', back: 'shell', marks: 'belly', top: 'leafhat', extra: 'bubbles' }), TRADE),
    f('Kettleback', 'Whistler', 'Boils when angry and whistles when it boils. Took a trip abroad and came back insufferable about it.',
      A('brute', ['#78a060', '#e8e8f0', '#4070b8'], { ears: 'none', snout: 'beak', mouth: 'none', tail: 'stub', back: 'shell', marks: 'plates+bands', arms: 'fist', eyes: 'tired', top: 'hat', age: 2, size: 1.12 })),
  ]),
  L('bulwark', 'bulwarkA', [69, 118, 127, 31, 58, 82], [2, 3], 190, [
    f('Scarabble', 'Roller', 'Pushes a ball of something around all day. Do not ask what. Do not touch it.',
      A('bug', ['#4878a8', '#284868', '#f8d030'], { ears: 'antenna', mouth: 'smile', marks: 'twotone+ladybug' }), 26),
    f('Scarabulk', 'Juggernaut', 'The ball got bigger. So did it. Ancient kings were buried with one for protection, and for the smell.',
      A('golem', ['#285888', '#183048', '#f8d030'], { ears: 'horn', eyes: 'angry', mouth: 'frown', marks: 'core', top: 'horn', back: 'bugwings' })),
  ]),
  L('bulwark', 'bulwarkB', [122, 51, 88, 62, 143, 26], [2, 3], 190, [
    f('Sheepish', 'Bashful', 'Embarrassed about everything, all the time. Hides in its own wool when complimented.',
      A('pup', ['#f8f0f0', '#f0d8e0', '#503848'], { ears: 'flop', eyes: 'happy', mouth: 'smile', tail: 'puff', back: 'wool', snout: 'button' }), 26),
    f('Baalwark', 'Wool Wall', 'Six feet of fleece between you and it. Special attacks get lost in there. So have two tamers.',
      A('brute', ['#e8e0e8', '#c0b0c8', '#403040'], { ears: 'flop', snout: 'button', mouth: 'frown', tail: 'puff', back: 'wool', top: 'ramhorns', marks: 'pads', eyes: 'tired', arms: 'fist' })),
  ]),
  L('bulwark', 'bulwarkA', [140, 45, 100, 50, 85, 30], [3], 120, [
    f('Purrloaf', 'Loaf', 'No visible legs. No visible plans. Sits on whatever you need most and cannot be moved by science.',
      A('blob', ['#e8a860', '#f8e8c8', '#f890a8'], { ears: 'point', eyes: 'sleepy', mouth: 'cat', tail: 'long', marks: 'stripes+whiskers+cheeks', age: 2 })),
  ]),
  L('bulwark', 'bulwarkB', [120, 85, 150, 30, 110, 30], [4], 45, [
    f('Vaultoise', 'Strongbox', 'A tortoise with a combination lock. Nobody knows what is inside. It forgot the combination in 1987.',
      A('quad', ['#789060', '#586070', '#f8d030'], { ears: 'none', snout: 'beak', mouth: 'none', tail: 'stub', back: 'shell', marks: 'plates+bands+scar', eyes: 'tired' })),
  ]),

  // ---------------------------------------------------------------- Mystic
  L('mystic', 'mysticB', [58, 43, 60, 160, 114, 90], [1, 1, 1], 120, [
    f('Wickid', 'Little Flame', 'A candle that learned to walk. Plays with itself, which is to say, with fire.',
      A('column', ['#f8f0d8', '#e8d8b0', '#f87820'], { eyes: 'sparkle', mouth: 'smile', marks: 'drip', top: 'flame' }), 20),
    f('Waxwitch', 'Hex Candle', 'Melts a little every time it casts. Considers this a fair trade and a good look.',
      A('fae', ['#f0e8d0', '#584078', '#f87820'], { eyes: 'big', mouth: 'smirk', marks: 'hair', top: 'hat', extra: 'flames', age: 2, eye: '#f87820' }), 46),
    f('Chandelich', 'Dread Light', 'Hangs in ruined ballrooms and lights them for no one. Five flames, each one a bad idea it had.',
      A('kraken', ['#d8d0e8', '#483868', '#58d0f8'], { eyes: 'slit', mouth: 'smirk', marks: 'gloss', top: 'flame', extra: 'flames', eye: '#58d0f8' })),
  ]),
  L('mystic', 'mysticA', [59, 37, 55, 131, 89, 124], [1, 1, 1], 200, [
    f('Bookwurm', 'Reader', 'Eats one page a day and remembers all of it. Has strong feelings about spoilers.',
      A('grub', ['#c8e0a0', '#f8f8e0', '#8868e0'], { ears: 'antenna', eyes: 'big', mouth: 'smile', marks: 'bands', top: 'bow' }), 12),
    f('Cocoonundrum', 'Puzzle', 'Sealed itself in to think. That was a while ago. Occasionally a small voice says "hm."',
      A('column', ['#b8a8d8', '#e8e0f8', '#f8d030'], { eyes: 'sleepy', mouth: 'o', marks: 'ribs', extra: 'zzz', top: 'none', age: 1, size: 1.1 }), night(30)),
    f('Mothematics', 'Proof', 'Solved for X. X was the lamp. Draws equations in the dust on its own wings.',
      A('fae', ['#e8e0d0', '#786890', '#f8d030'], { ears: 'feeler', eyes: 'bug', mouth: 'smile', back: 'butterfly', marks: 'thirdeye', extra: 'stars', eye: '#8868e0' })),
  ]),
  L('mystic', 'mysticB', [112, 32, 66, 120, 148, 52], [1, 2], 120, [
    f('Jellybeam', 'Glow', 'A small jelly with a night light inside. Drifts into rooms and improves them.',
      A('float', ['#b8d8f8', '#f8f8ff', '#f090c0'], { eyes: 'sparkle', mouth: 'o', marks: 'tentacles+gloss+speckle' }), TRADE),
    f('Medusage', 'Deep Thought', 'Three hundred years old and has advice. The advice is always "drift." Wisdom came with travel.',
      A('kraken', ['#88a8f0', '#e8d0f8', '#f8e890'], { eyes: 'tired', mouth: 'smile', marks: 'gloss+speckle+thirdeye', top: 'halo', extra: 'orbs' })),
  ]),
  L('mystic', 'mysticA', [68, 90, 66, 119, 69, 108], [1, 1], 90, [
    f('Sparkit', 'Flicker', 'A fox kit that throws sparks when it sneezes. It has allergies. Keep it away from the curtains.',
      A('pup', ['#f8c868', '#fff0d0', '#f86838'], { ears: 'point', eyes: 'sparkle', mouth: 'kitty', tail: 'flame', marks: 'tufts+belly+socks', snout: 'button' }), item('glowstick')),
    f('Kitsunova', 'Starburst', 'Nine tails by legend, two by budget. Each one ends in a small, badly behaved star.',
      A('quad', ['#f8e8f8', '#b888f0', '#f8d030'], { ears: 'lynx', snout: 'long', mouth: 'smirk', tail: 'twin', marks: 'chestfur+tufts+diamond+socks', top: 'star', extra: 'stars', eyes: 'slit', eye: '#f8a020' })),
  ]),
  L('mystic', 'mysticB', [85, 50, 95, 115, 85, 60], [1], 75, [
    f('Owlchemist', 'Transmute', 'Turns lead into gold and gold into debt. The goggles are prescription.',
      A('bird', ['#806848', '#e8d8b0', '#58c8a0'], { ears: 'tuft', eyes: 'wide', snout: 'beak', marks: 'belly+mask', top: 'hat', extra: 'bubbles', age: 2 })),
  ]),
  L('mystic', 'mysticA', [105, 80, 85, 105, 55, 25], [1], 150, [
    f('Cosmole', 'Stargazer', 'Blind as a boot and mapped the whole sky anyway. Digs observatories. Bumps into the telescope.',
      A('chibi', ['#584868', '#c8b8d8', '#f8e060'], { ears: 'none', eyes: 'happy', snout: 'long', mouth: 'smile', tail: 'stub', marks: 'belly+pinknose', extra: 'stars', arms: 'claw', age: 2 })),
  ]),

  // ---------------------------------------------------------------- Venom
  L('venom', 'venomA', [73, 126, 69, 85, 62, 115], [1, 2, 2], 90, [
    f('Ocelattle', 'Rattle', 'An ocelot kitten with a rattle on its tail and a ribbon it tied itself. Shakes it when happy, nervous, or plotting.',
      A('pup', ['#ecc880', '#8a5a30', '#b070d8'], { ears: 'point', eyes: 'sparkle', mouth: 'kitty', tail: 'rattle', marks: 'eyepatch+diamond+ruff+whiskers+rosettes', extra: 'ribbon', eye: '#7850c8' }), 18),
    f('Rattlynx', 'Warning Shot', 'The rattle got louder and the patience got shorter. You get one warning. It is not a long one.',
      A('quad', ['#dca850', '#6a3c20', '#a058d0'], { ears: 'lynx', eyes: 'big', snout: 'button', mouth: 'fang', tail: 'rattle', marks: 'rosettes+diamond+tufts+ruff+belly', eye: '#7850c8' }), 36),
    f('Jaguarattle', 'Last Sound', 'Moves without a sound until it wants you to hear it. By then the rattle is a courtesy.',
      A('quad', ['#c88c30', '#4a2810', '#9040c8'], { ears: 'lynx', snout: 'long', mouth: 'fang', tail: 'rattle', marks: 'rosettes+diamond+tufts+chestfur+belly+mane', back: 'spikes', eye: '#c060f0' })),
  ], { sig: [[50, 'lastcall']] }),
  L('venom', 'venomB', [129, 61, 76, 105, 87, 42], [1, 2, 2], 200, [
    f('Polliwart', 'Blemish', 'A tadpole with one wart and a lot of confidence. Do not lick it. People keep licking it.',
      A('fish', ['#70b8a0', '#d8f0c0', '#a058c8'], { eyes: 'sparkle', marks: 'belly+spots' }), 16),
    f('Toadstool', 'Fun Guy', 'Grew a mushroom on its head and now it is all anyone talks about. Lovely at parties. Do not eat the hat.',
      A('squat', ['#78a858', '#e8f0b0', '#e84858'], { ears: 'bulge', eyes: 'bead', marks: 'belly+spots', top: 'cap' }), 34),
    f('Bufoon', 'Court Jester', 'Tells jokes so bad they are technically toxic. The warts are load-bearing. Somebody keeps kissing it anyway.',
      A('brute', ['#588848', '#d8e0a0', '#c838a8'], { ears: 'bulge', eyes: 'wide', mouth: 'smirk', snout: 'none', marks: 'belly+spots+pads', top: 'cap', arms: 'fist', tail: 'none' })),
  ]),
  L('venom', 'venomA', [69, 81, 65, 119, 77, 84], [1, 2, 2], 190, [
    f('Hisskid', 'Sass', 'Hisses at the rain. Hisses at its dinner. Has never once been wrong, according to it.',
      A('serpent', ['#88c860', '#f0f0a0', '#e04060'], { eyes: 'big', mouth: 'tongue', marks: 'belly', eye: '#f8d030' }), 20),
    f('Hissyfit', 'Meltdown', 'Throws a tantrum with venom in it. The hood flares when it is losing an argument, so it is always flared.',
      A('serpent', ['#58a848', '#e8e080', '#c83058'], { eyes: 'angry', mouth: 'fang', marks: 'belly+hood+stripes', eye: '#f8d030' }), 38),
    f('Hisstrionic', 'Drama Queen', 'Faints on purpose. Demands a spotlight. Bites the understudy. The crown was a gift from itself.',
      A('naga', ['#388848', '#e0d070', '#b02050'], { eyes: 'slit', mouth: 'fang', marks: 'hood+scales', top: 'crown', tail: 'rattle', arms: 'claw', eye: '#f8d030' })),
  ]),
  L('venom', 'venomB', [98, 96, 96, 80, 57, 53], [1, 2], 150, [
    f('Odorable', 'Whiff', 'So cute you will pick it up. So pungent you will put it down. Both happen within one second.',
      A('pup', ['#383040', '#f8f8f8', '#f890c0'], { ears: 'round', eyes: 'sparkle', mouth: 'kitty', tail: 'fluff', marks: 'blaze+belly+cheeks', snout: 'button' }), item('scentedcandle')),
    f('Stankenstein', 'Abomination', 'Stitched together from six smells that should never have met. It lives. Open a window.',
      A('brute', ['#404850', '#b8d8a0', '#88c040'], { ears: 'round', snout: 'button', mouth: 'teeth', tail: 'fluff', marks: 'blaze+belly+scar+patches', arms: 'fist', eyes: 'tired', extra: 'drips' })),
  ]),
  L('venom', 'venomB', [105, 46, 76, 91, 111, 21], [2, 2], 255, [
    f('Sluggish', 'Monday', 'Would love to help. Cannot. It is a whole thing. Leaves a trail of excuses.',
      A('snail', ['#c8d878', '#a8b858', '#f8f8f8'], { eyes: 'sleepy', mouth: 'frown', extra: 'zzz' }), 28),
    f('Slimeball', 'Sleaze', 'Winks at everyone. Calls you "sweetheart." Leaves a residue on handshakes, furniture, and reputations.',
      A('blob', ['#98c838', '#d8f080', '#e84888'], { eyes: 'tired', mouth: 'smirk', marks: 'gloss+arms+spots', top: 'tophat', extra: 'drips', age: 3 })),
  ]),
  L('venom', 'venomA', [65, 120, 125, 40, 60, 85], [2], 75, [
    f('Scornpion', 'Contempt', 'Does not sting out of anger. Stings out of disappointment. Looks at you like you know what you did.',
      A('crab', ['#786098', '#483868', '#e8d040'], { mouth: 'frown', eyes: 'angry', tail: 'sting', marks: 'spots', age: 3 })),
  ]),
  L('venom', 'venomB', [60, 60, 130, 100, 75, 35], [2], 120, [
    f('Huffenpuff', 'Blowhard', 'Inflates when insulted, which is constantly. Technically a delicacy. Technically lethal. Technically rude.',
      A('blob', ['#e8d868', '#f8f8e0', '#a878d0'], { eyes: 'wide', mouth: 'o', marks: 'spots+arms', back: 'quills', tail: 'fin', age: 2 })),
  ]),
];
