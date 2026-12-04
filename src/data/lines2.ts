// Family lines 38-74: the Spiker, Nurturer, Berserker, Trickster and Saboteur families, then the four legendary
// Good Boys. Same shorthand as lines1.ts.
import { A, L, f, type LineDef } from './linedef';

const TRADE = { how: 'trade' as const };
const BOND = { how: 'bond' as const };
const item = (id: string): { how: 'item'; item: string } => ({ how: 'item', item: id });
const night = (lv: number): { how: 'night'; lv: number } => ({ how: 'night', lv });

export const LINES_B: LineDef[] = [
  // ---------------------------------------------------------------- Spiker
  L('spiker', 'spikerA', [83, 136, 113, 37, 75, 76], [1, 2, 3], 150, [
    f('Hedgehug', 'Ouch', 'All it wants is a hug. It has never had one that went well.',
      A('pup', ['#c8a880', '#f8e8d0', '#806048'], { ears: 'round', eyes: 'sparkle', mouth: 'smile', tail: 'none', back: 'quills', snout: 'button', marks: 'belly+pinknose', pose: 'hug' }), 18),
    f('Hedgehurt', 'Told You So', 'Stopped asking for hugs. Started offering them. This is not an improvement.',
      A('chibi', ['#a88860', '#f0d8b8', '#604838'], { ears: 'round', eyes: 'angry', mouth: 'smirk', tail: 'none', back: 'quills', snout: 'button', marks: 'belly', arms: 'claw', pose: 'cross' }), 36),
    f('Quillotine', 'Heads Up', 'Every quill is sharpened daily and named after someone. The collar is from a costume shop. The rest is real.',
      A('quillfan', ['#806040', '#e8d0a8', '#c03838'], { ears: 'round', snout: 'long', mouth: 'fang', marks: 'scar', eyes: 'fierce' })),
  ]),
  L('spiker', 'spikerB', [131, 88, 117, 55, 91, 18], [1, 2, 3], 190, [
    f('Cactuddle', 'Prickly Pal', 'A small cactus that follows you home. Wants to sleep on the bed. Cannot understand the screaming.',
      A('column', ['#78c068', '#f8f8a0', '#f078a8'], { eyes: 'sparkle', mouth: 'smile', marks: 'arms+ribs', top: 'flower', pose: 'hug' }), 22),
    f('Cactitude', 'Thorny', 'Grew arms just to cross them. Sighs loudly. Has needles and uses them conversationally.',
      A('column', ['#58a050', '#e8e888', '#e84878'], { eyes: 'tired', mouth: 'frown', marks: 'arms+ribs', top: 'bow', age: 2, pose: 'cross' }), 40),
    f('Cactastrophe', 'Dry Spell', 'Ninety years old, eleven feet tall, and done being nice. Deserts form around it out of respect.',
      A('saguaro', ['#488840', '#78b060', '#f04878'], { eyes: 'fierce', mouth: 'teeth', eye: '#f8d848' })),
  ]),
  L('spiker', 'spikerA', [58, 72, 168, 59, 101, 27], [2, 3], 190, [
    f('Urchild', 'Tide Pool', 'A spiky ball with big dreams and no hands. Collects shells it cannot hold.',
      A('blob', ['#685088', '#a888c8', '#f8a8c8'], { eyes: 'sparkle', mouth: 'smile', back: 'quills', marks: 'gloss', pose: 'dream' }), item('blueprints')),
    f('Urchitect', 'Master Builder', 'Designs reefs with excellent bones and no doors. Charges by the hour. Every room has spikes.',
      A('builder', ['#503868', '#8868a8', '#58d0f0'], { eyes: 'happy', mouth: 'smirk' })),
  ]),
  L('spiker', 'spikerB', [64, 74, 94, 108, 82, 73], [1, 2], 150, [
    f('Rosebuddy', 'Sweetheart', 'Hands you a flower. The flower is itself. There are thorns on the handshake.',
      A('plant', ['#f8d0d8', '#f06088', '#58a848'], { eyes: 'sparkle', mouth: 'smile', marks: 'petals+cheeks', pose: 'offer' }), item('plantfood')),
    f('Thornado', 'Whirl of Thorns', 'Spins when angry and it is always a little angry. Gardeners speak of it in the past tense.',
      A('twister', ['#c82850', '#487838', '#f8d030'], { eyes: 'fierce', mouth: 'fang', eye: '#f8d030' })),
  ]),
  L('spiker', 'spikerA', [94, 95, 104, 65, 60, 72], [2, 2], 150, [
    f('Geckouch', 'Stubbed Toe', 'Sticks to walls and to its story. Drops its tail when nervous, then steps on it.',
      A('squat', ['#d8b868', '#f8e8b0', '#e87838'], { eyes: 'big', mouth: 'smile', tail: 'spike', back: 'spikes', marks: 'belly+spots', pose: 'ouch' }), 30),
    f('Iguanope', 'Hard Pass', 'Has seen your offer and declines. Basks on rocks, covered in spines, saying no to things.',
      A('basker', ['#b89848', '#f0e0a0', '#d85828'], { ears: 'none', snout: 'long', mouth: 'frown', eyes: 'sleepy' })),
  ]),
  L('spiker', 'spikerB', [70, 60, 105, 35, 115, 55], [2], 200, [
    f('Burrito', 'Hitchhiker', 'A burr that got on your sock in the first field and is still there. It has named you.',
      A('hitcher', ['#a88850', '#d8c088', '#78a848'], { eyes: 'happy', mouth: 'open' })),
  ]),
  L('spiker', 'spikerA', [80, 95, 150, 30, 110, 50], [3], 60, [
    f('Pangopine', 'Pinecone', 'A pangolin crossed with a pine tree. Curls into a cone, rolls downhill, regrets nothing, smells like winter.',
      A('roller', ['#806848', '#a8c078', '#e8d8b0'], { mouth: 'open', eyes: 'happy' })),
  ]),

  // ---------------------------------------------------------------- Nurturer
  L('nurturer', 'nurturerA', [99, 45, 63, 120, 130, 43], [2, 2, 3], 190, [
    f('Alpacuddle', 'Fluff', 'Ninety percent fluff by volume. The other ten percent is also fluff. Hums when held.',
      A('pup', ['#f8f0e0', '#f0dcc0', '#f8a8c0'], { ears: 'point', eyes: 'happy', mouth: 'smile', tail: 'puff', back: 'wool', snout: 'button', marks: 'cheeks', pose: 'sit' }), 20),
    f('Llamaste', 'Calm', 'Breathes in for four, out for six, and spits for accuracy. Very centered. Do not test it.',
      A('quad', ['#f0e0c8', '#d8b890', '#58b8a8'], { ears: 'point', snout: 'button', mouth: 'smile', tail: 'puff', marks: 'ruff+chestfur+socks', eyes: 'happy', pose: 'tall' }), 38),
    f('Llamazing', 'Guru', 'Leads retreats in the high passes. Heals what ails you. Charges for parking.',
      A('lotus', ['#f8f0e0', '#e8a850', '#58b8a8'], { ears: 'point', eyes: 'happy', mouth: 'smile', snout: 'button', marks: 'diamond' })),
  ]),
  L('nurturer', 'nurturerA', [90, 79, 59, 111, 90, 96], [2, 2, 3], 120, [
    f('Fawnd', 'Crush', 'Falls in love with every tamer it meets. Follows them home. Leaves flowers on the step.',
      A('pup', ['#e0b078', '#f8f0d8', '#f078a0'], { ears: 'leaf', eyes: 'sparkle', mouth: 'smile', tail: 'stub', marks: 'spots+belly+socks', top: 'sprout', pose: 'beg' }), BOND),
    f('Deerest', 'Beloved', 'Writes you letters in clover. Remembers your birthday. A little much, honestly, but it means well.',
      A('quad', ['#d09858', '#f8e8c8', '#58a848'], { ears: 'leaf', snout: 'button', mouth: 'smile', tail: 'leaf', marks: 'spots+belly+socks+chestfur', top: 'flower', eyes: 'big', pose: 'paw' }), 40),
    f('Endeerment', 'True Love', 'A forest grows where it sleeps. Its antlers bloom in spring. Looks at you like you are the only tamer alive.',
      A('bower', ['#b88048', '#f0e0c0', '#48a048'], { ears: 'leaf', snout: 'long', mouth: 'smile', eyes: 'big', eye: '#48a048' })),
  ]),
  L('nurturer', 'nurturerB', [101, 113, 89, 48, 80, 64], [2, 2, 3], 255, [
    f('Chickpea', 'Peep', 'Round, yellow, and convinced you are its mother. You are now its mother.',
      A('bird', ['#f8e070', '#fff8c8', '#f89030'], { eyes: 'sparkle', marks: 'cheeks', top: 'sprout', tail: 'none', pose: 'hop' }), 16),
    f('Henpeck', 'Nag', 'Reminds you to wear a coat. Reminds you to call. Reminds you with its beak.',
      A('bird', ['#f8f0e8', '#e8d0b8', '#e84038'], { eyes: 'angry', marks: 'belly', top: 'crest', tail: 'fan', snout: 'beak', pose: 'point' }), 34),
    f('Motherclucker', 'Den Mother', 'Raised forty chicks and three tamers. Will feed you, fix you, and then fight whoever did this to you.',
      A('broody', ['#f8f0e8', '#d8b890', '#d83030'], { ears: 'none', snout: 'beak', mouth: 'none', eyes: 'angry' })),
  ]),
  L('nurturer', 'nurturerA', [120, 65, 113, 63, 105, 24], [2, 3], 120, [
    f('Koalaby', 'Hush', 'Sings you to sleep and then takes your pillow. Asleep twenty-two hours a day, clinging to someone.',
      A('chibi', ['#a8a8b8', '#e8e8f0', '#584858'], { ears: 'big', eyes: 'sleepy', mouth: 'smile', tail: 'none', snout: 'button', marks: 'belly', extra: 'zzz', pose: 'sleep' }), BOND),
    f('Koalmdown', 'Deep Breath', 'Holds you firmly by the shoulders and waits. It has all day. It has had eucalyptus.',
      A('clinger', ['#8890a0', '#d8d8e8', '#58b890'], { mouth: 'smile', eyes: 'sleepy' })),
  ]),
  L('nurturer', 'nurturerA', [169, 51, 68, 89, 105, 38], [2, 3], 90, [
    f('Capybuddy', 'Everybody\'s Friend', 'Gets along with everyone, including things that eat it. Birds sit on it. It allows this.',
      A('quad', ['#b08860', '#d8b890', '#f8a030'], { ears: 'round', snout: 'button', mouth: 'smile', tail: 'none', eyes: 'happy', age: 1, size: 1.08, pose: 'lie' }), BOND),
    f('Capybarista', 'Regular', 'Knows your order and your problems. Pours something warm, says nothing, fixes everything.',
      A('tub', ['#a07850', '#f8f0e0', '#58a070'], { eyes: 'happy' })),
  ]),
  L('nurturer', 'nurturerB', [131, 98, 79, 53, 85, 14], [2, 3], 150, [
    f('Sloothe', 'Slow Hug', 'Hugs take four minutes. You will not be released early. You will feel better anyway.',
      A('chibi', ['#b8a888', '#e8dcc0', '#685840'], { ears: 'none', eyes: 'happy', mouth: 'smile', tail: 'none', marks: 'mask+belly', arms: 'claw', pose: 'hug' }), BOND),
    f('Slothario', 'Smooth', 'Winks in slow motion. Has a robe. Has a jazz record. Will get around to breaking your heart eventually.',
      A('hanger', ['#a09070', '#e0d4b8', '#a03058'], { ears: 'none', snout: 'button', mouth: 'smirk', marks: 'eyepatch', eyes: 'tired' })),
  ]),
  L('nurturer', 'nurturerA', [80, 40, 85, 125, 80, 75], [3], 90, [
    f('Casserowl', 'Potluck', 'Shows up when you are sad with a hot dish and no questions. The dish is always returned full.',
      A('hugger', ['#b08858', '#f0e0c0', '#e87838'], { eyes: 'big', eye: '#604028' })),
  ]),

  // ---------------------------------------------------------------- Berserker
  L('berserker', 'berserkerA', [107, 140, 83, 37, 72, 91], [1, 1, 2], 120, [
    f('Wolverwhine', 'Complaint', 'Nothing is fair and everyone is going to hear about it. Bites when ignored. Bites when not ignored.',
      A('pup', ['#685040', '#e8d0a0', '#c03030'], { ears: 'round', eyes: 'angry', mouth: 'fang', tail: 'brush', marks: 'blaze+belly+tufts', snout: 'button', pose: 'stomp' }), 22),
    f('Wolvermean', 'Bad Mood', 'Woke up angry and has kept the streak alive for years. Picks fights with bears. Picks fights with weather.',
      A('quad', ['#584030', '#d8b880', '#c03030'], { ears: 'round', snout: 'long', mouth: 'fang', tail: 'brush', marks: 'blaze+belly+tufts+scar+saddle', eyes: 'angry', pose: 'brace' }), 40),
    f('Wolverrage', 'Red Mist', 'Stops feeling pain around half health and stops making decisions shortly after. Wins anyway, usually.',
      A('cornered', ['#483028', '#c8a068', '#e02828'], { eyes: 'fierce', eye: '#f83030' })),
  ]),
  L('berserker', 'berserkerB', [83, 125, 63, 84, 53, 92], [1, 1, 2], 150, [
    f('Goosebump', 'Hiss', 'A fluffy gosling that makes the hair on your arms stand up. It already knows where you live.',
      A('bird', ['#f8f0c0', '#fff8e0', '#f89030'], { eyes: 'wide', snout: 'bill', marks: 'cheeks', tail: 'stub', pose: 'spread' }), 20),
    f('Hooligoose', 'Menace', 'Steals hats. Chases cyclists. Owns the pond and half the parking lot. Has never been made to stop.',
      A('bird', ['#f0f0f0', '#c8c8d0', '#f89030'], { eyes: 'wide', snout: 'bill', marks: 'belly', tail: 'fan', top: 'mohawk', pose: 'flap' }), 44),
    f('Gandemonium', 'Total Chaos', 'The honk carries four miles. Windows break at two. Whole towns have agreed, quietly, to move.',
      A('honker', ['#e8e8f0', '#383848', '#f87820'], { eyes: 'wide' })),
  ]),
  L('berserker', 'berserkerA', [48, 129, 42, 42, 43, 146], [1, 2], 190, [
    f('Chihuahuh', 'Say What', 'Did not hear you, does not like your tone. Vibrates at a frequency only its enemies can feel.',
      A('pup', ['#e8c898', '#f8f0e0', '#f890a8'], { ears: 'bat', eyes: 'wide', mouth: 'fang', tail: 'curl', marks: 'tufts+belly', snout: 'button', extra: 'sweat', pose: 'shiver' }), 24),
    f('Chihuahorror', 'Small Terror', 'Seven pounds of teeth and conviction. Has cleared rooms. Has cleared buildings. Sleeps in a handbag.',
      A('gremlin', ['#d0a870', '#383038', '#e83030'], { ears: 'none', snout: 'button', mouth: 'teeth', marks: 'tufts+scar', eyes: 'wide' })),
  ]),
  L('berserker', 'berserkerB', [137, 120, 57, 33, 67, 66], [1, 2], 190, [
    f('Hamgry', 'Empty Bowl', 'Fine a minute ago. The cheeks are empty now and so is its mercy.',
      A('chibi', ['#f0c888', '#fff8e8', '#f8a0a0'], { ears: 'round', eyes: 'angry', mouth: 'cat', tail: 'stub', marks: 'cheeks+belly+patches', pose: 'tantrum' }), 28),
    f('Hamageddon', 'The End', 'Got out of the cage once. The city has been rebuilt since. It runs on the wheel to charge up.',
      A('wheel', ['#e0a858', '#f8f0d8', '#e03030'], { mouth: 'teeth', eyes: 'angry' })),
  ]),
  L('berserker', 'berserkerA', [130, 150, 95, 45, 60, 40], [2], 60, [
    f('Tantrumpet', 'Fanfare', 'Announces its own tantrums with a fanfare. Never forgets, never forgives, never uses an indoor voice.',
      A('trumpeter', ['#8898b0', '#c8d0e0', '#f8f0e0'], { eyes: 'angry' })),
  ]),
  L('berserker', 'berserkerB', [65, 155, 60, 55, 40, 110], [2], 90, [
    f('Cockadoodoom', 'Wake-Up Call', 'Crows at four in the morning to announce the end of the world. Has been right about the time, at least.',
      A('crower', ['#c83828', '#284838', '#f8c030'], { eyes: 'angry', eye: '#f8d030' })),
  ]),

  // ---------------------------------------------------------------- Trickster
  L('trickster', 'tricksterA', [88, 111, 83, 60, 67, 111], [1, 1, 1], 150, [
    f('Rascoon', 'Sticky Paws', 'Washes its hands before and after stealing your lunch. Considers this manners.',
      A('pup', ['#989098', '#e8e0e8', '#383038'], { ears: 'round', eyes: 'sparkle', mouth: 'cat', tail: 'ring', marks: 'mask+belly+tufts', snout: 'button', pose: 'beg' }), 18),
    f('Racketoon', 'Small Business', 'Runs four card games and a protection scheme out of a dumpster. Very organized. Files nothing.',
      A('chibi', ['#807888', '#e0d8e0', '#302830'], { ears: 'round', eyes: 'tired', mouth: 'smirk', tail: 'ring', marks: 'mask+belly+tufts', snout: 'button', arms: 'claw', pose: 'rub' }), 36),
    f('Kleptocoon', 'Kingpin', 'Has stolen from every tamer in the valley, including you, including just now. Check your pockets.',
      A('sneak', ['#686070', '#d8d0d8', '#f8d030'], { mouth: 'smirk', eyes: 'slit', eye: '#f8d030' })),
  ]),
  L('trickster', 'tricksterB', [60, 64, 53, 125, 72, 121], [1, 1, 1], 200, [
    f('Peckpocket', 'Light Beak', 'Lands on your shoulder, compliments your coat, leaves with your wallet. Adorable about it.',
      A('bird', ['#485068', '#d8e0f0', '#f8c030'], { eyes: 'sparkle', marks: 'belly+mask', tail: 'stub', top: 'crest', pose: 'tilt' }), 16),
    f('Magpilfer', 'Shiny Thief', 'Takes rings, keys, and anything left on a windowsill. The nest is mostly evidence.',
      A('bird', ['#283048', '#f0f0f8', '#58a8e8'], { eyes: 'tired', marks: 'belly', tail: 'fan', top: 'plume', snout: 'beak', pose: 'strut' }), 34),
    f('Corvillain', 'Mastermind', 'Seven steps ahead and monologuing about it. Holds grudges across generations. The cape is stolen.',
      A('cloak', ['#202838', '#484058', '#a058d8'], { eyes: 'slit', eye: '#c058f0' })),
  ]),
  L('trickster', 'tricksterA', [60, 115, 53, 49, 57, 166], [1, 1, 1], 190, [
    f('Wheeasel', 'Zoom', 'Says "whee" the entire time it is doing whatever it should not be doing.',
      A('pup', ['#e8c080', '#fff8e8', '#806040'], { ears: 'round', eyes: 'happy', mouth: 'open', tail: 'long', marks: 'belly+socks', snout: 'button', pose: 'hop' }), 16),
    f('Stoatally', 'For Sure', 'Agrees to everything, shows up to nothing, and is somehow already gone. Totally.',
      A('quad', ['#d8a860', '#fff8e8', '#584030'], { ears: 'round', snout: 'button', mouth: 'smirk', tail: 'long', marks: 'belly+socks+tailtip+mask', eyes: 'tired', pose: 'walk' }), 34),
    f('Polecatapult', 'Launched', 'Does not run at you. Arrives. Witnesses describe a sound, a smell, and then the floor.',
      A('missile', ['#c89850', '#f8f0e0', '#403028'], { eyes: 'fierce' })),
  ]),
  L('trickster', 'tricksterB', [80, 85, 98, 86, 97, 79], [1, 1], 90, [
    f('Camoleon', 'Hide and Seek', 'You have not found one. One has let you see it. There are four more in the room.',
      A('squat', ['#78b868', '#d8e8a8', '#e8a030'], { eyes: 'wide', mouth: 'smile', tail: 'curl', marks: 'belly+bands', top: 'crest', pose: 'sneak' }), TRADE),
    f('Shameleon', 'Blush', 'Turns red when caught, green when jealous, plaid when confused. Came back from abroad with stories it should not tell.',
      A('shy', ['#58a8a0', '#f0d8b0', '#e84888'])),
  ]),
  L('trickster', 'tricksterA', [74, 105, 43, 70, 52, 136], [1, 1], 190, [
    f('Dingbat', 'Oops', 'Flies into the same window every morning. Blames the window. Hangs upside down to think; it does not help.',
      A('chibi', ['#7868a0', '#c8b8e0', '#f890b0'], { ears: 'bat', eyes: 'wide', mouth: 'fang', tail: 'none', back: 'tinywings', marks: 'belly', pose: 'onhead' }), night(26)),
    f('Acrobat', 'High Wire', 'Triple somersault, half twist, lands on your face. Works without a net. You are the net.',
      A('wirewalker', ['#584880', '#e84868', '#f8d030'], { ears: 'bat', eyes: 'big', mouth: 'fang', eye: '#f8d030' })),
  ]),
  L('trickster', 'tricksterB', [100, 65, 65, 110, 85, 70], [1], 75, [
    f('Mocktopus', 'Impression', 'Does a perfect impression of you, your voice, and your walk, with eight arms, to your face.',
      A('mimic', ['#e88868', '#f8d8c0', '#58b8c8'], { eyes: 'big', mouth: 'smirk' })),
  ]),

  // ---------------------------------------------------------------- Saboteur
  L('saboteur', 'saboteurA', [72, 118, 56, 72, 64, 138], [1, 2, 2], 150, [
    f('Meowlice', 'Whoops', 'Looks you in the eye and pushes the glass off the table. Slowly. So you can watch.',
      A('pup', ['#484050', '#f8f8f8', '#a8d848'], { ears: 'point', eyes: 'slit', mouth: 'kitty', tail: 'long', marks: 'belly+socks+whiskers+tailtip', eye: '#a8d848', pose: 'swat' }), 18),
    f('Purrpetrator', 'Suspect', 'Was nowhere near the vase. Has an alibi. The alibi is also a cat.',
      A('quad', ['#383040', '#e8e8f0', '#a8d848'], { ears: 'point', snout: 'button', mouth: 'smirk', tail: 'long', marks: 'belly+socks+mask+tufts+tailtip', eyes: 'slit', eye: '#a8d848', pose: 'prowl' }), 36),
    f('Catastrophe', 'Calamity', 'Nine lives, all of them spent ruining yours. Leaves a room worse than it found it, on principle.',
      A('calamity', ['#3a3048', '#584868', '#b8e848'], { ears: 'lynx', snout: 'button', mouth: 'fang', marks: 'tufts+scar', eyes: 'slit', eye: '#b8e848' })),
  ]),
  L('saboteur', 'saboteurB', [125, 84, 103, 98, 114, 46], [1, 2, 3], 120, [
    f('Ingrat', 'Thankless', 'Eats the cheese, leaves a complaint about the cheese. Has never said thank you in its life.',
      A('chibi', ['#a8a098', '#e8e0d8', '#f898a8'], { ears: 'big', eyes: 'tired', mouth: 'frown', tail: 'rat', marks: 'belly+whiskers', snout: 'button', pose: 'hips' }), 24),
    f('Ratchet', 'Wrench', 'Loosens one bolt on everything it passes. Just one. You will find out which.',
      A('quad', ['#888078', '#d8d0c8', '#f8a030'], { ears: 'big', snout: 'long', mouth: 'teeth', tail: 'rat', marks: 'belly+scar+tufts', eyes: 'tired', pose: 'paw' }), 48),
    f('Bureaucrat', 'Red Tape', 'Your application to defeat it has been received and will be processed in six to eight turns. It took forever to get here; it is in no hurry now.',
      A('official', ['#787068', '#f0f0f0', '#c03030'], { ears: 'big', snout: 'long', mouth: 'frown', marks: 'whiskers', eyes: 'tired' })),
  ]),
  L('saboteur', 'saboteurB', [62, 39, 51, 138, 88, 102], [1, 2], 190, [
    f('Mothball', 'Closet Case', 'Lives in the back of the wardrobe and smells like your grandmother. Eats one sock from every pair.',
      A('blob', ['#e8e0d0', '#c8b8a0', '#a890c8'], { ears: 'feeler', eyes: 'sparkle', mouth: 'o', back: 'tinywings', marks: 'feet+speckle', pose: 'flutter' }), item('oldsweater')),
    f('Motheaten', 'Threadbare', 'Everything it touches gets holes: sweaters, plans, defenses, friendships. Drawn to the light of your hopes.',
      A('tatters', ['#c8b8a0', '#685878', '#e8d040'], { eyes: 'bug', mouth: 'frown', eye: '#e84848' })),
  ]),
  L('saboteur', 'saboteurA', [83, 94, 70, 62, 69, 112], [1, 2], 255, [
    f('Squabble', 'Bicker', 'Two of them will fight over one crumb for an hour while a loaf sits next to them.',
      A('bird', ['#a8a8b8', '#e0e0e8', '#f890a8'], { eyes: 'angry', marks: 'belly+bands', tail: 'stub', pose: 'puff' }), 26),
    f('Coodetat', 'Regime Change', 'Overthrew the park. Then the plaza. Statues are just places it has already won.',
      A('general', ['#787888', '#d8d8e0', '#c03048'], { eyes: 'angry' })),
  ]),
  L('saboteur', 'saboteurA', [68, 125, 109, 36, 70, 77], [1, 2], 190, [
    f('Weevilish', 'Mischief', 'Bores tiny holes in the pantry and in your confidence. The long nose is for getting into your business.',
      A('bug', ['#a87848', '#685030', '#f8d030'], { ears: 'antenna', eyes: 'tired', mouth: 'smirk', snout: 'trunk', marks: 'twotone', pose: 'scheme' }), 30),
    f('Weevildoer', 'Villain', 'Twirls its antennae like a moustache. Ties things to railway tracks. The lesser of two of them is still this.',
      A('schemer', ['#805838', '#403020', '#c03030'], { eyes: 'angry' })),
  ]),
  L('saboteur', 'saboteurB', [135, 45, 65, 100, 90, 20], [2], 150, [
    f('Redtapeworm', 'Form 27-B', 'Lives in filing cabinets and feeds on deadlines. You need a permit to battle it. The permit office is closed.',
      A('ribbon', ['#d84838', '#f8d8c8', '#f8f0e0'], { eyes: 'tired', mouth: 'frown' })),
  ]),
  L('saboteur', 'saboteurA', [115, 100, 80, 50, 105, 50], [2], 90, [
    f('Scapegoat', 'Fall Guy', 'It did not do it. It never does. It gets blamed anyway and has started keeping a list.',
      A('fallguy', ['#e8e0d0', '#a89880', '#484038'], { ears: 'flop', snout: 'button', mouth: 'frown', eyes: 'tired' })),
  ]),

  // ---------------------------------------------------------------- the four Good Boys
  L('mystic', 'mysticA', [120, 70, 90, 150, 110, 110], [2], 3, [
    f('Melancollie', 'Good Boy of Sighs', 'One of the Four Good Boys. Stares out of windows at rain it made itself. The stars on its coat are real and a little sad.',
      A('sighs', ['#6068b0', '#d8d8f8', '#f8e890'], { ears: 'point', snout: 'long', mouth: 'frown', marks: 'blaze+speckle', eyes: 'tired', eye: '#88a8f8', size: 1.06 })),
  ], { legendary: true, sig: [[45, 'entropy']] }),
  L('nurturer', 'nurturerA', [150, 90, 110, 110, 130, 60], [3], 3, [
    f('Dozerman', 'Good Boy of Naps', 'One of the Four Good Boys. Has slept through three ages of the world. Whoever it lies on is healed, and stuck.',
      A('naps', ['#383848', '#b88850', '#f8e8c0'], { eyes: 'sleepy', size: 1.06 })),
  ], { legendary: true, sig: [[45, 'dreameater']] }),
  L('berserker', 'berserkerA', [120, 160, 85, 80, 85, 120], [2], 3, [
    f('Hangryhound', 'Good Boy of Dinner', 'One of the Four Good Boys. It is six o\'clock somewhere and nobody has fed it. Empires have fallen over less.',
      A('dinner', ['#b83828', '#f8d090', '#f87820'], { ears: 'point', snout: 'long', mouth: 'fang', marks: 'scar', eyes: 'fierce', eye: '#f8e030', size: 1.06 })),
  ], { legendary: true, sig: [[45, 'worldender']] }),
  L('trickster', 'tricksterB', [95, 115, 85, 115, 90, 150], [2], 3, [
    f('Corgiggle', 'Good Boy of Zoomies', 'One of the Four Good Boys. Runs so fast it arrives before it leaves. The laughing never stops. Short legs; do not mention it.',
      A('zoomies', ['#f0a848', '#fff8e8', '#58d0e8'], { ears: 'point', snout: 'button', mouth: 'open', marks: 'blaze', eyes: 'sparkle', eye: '#58d0e8' })),
  ], { legendary: true, sig: [[45, 'timeskip']] }),
];

