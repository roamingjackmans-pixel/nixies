// What you read when you look at things: TVs, bookshelves, beds, the Care Club treat machine, the Play Pen gate, the
// lab machine, statues, desks, houseplants, gravestones and podiums. Every one in the world has its own line
// (src/world/flavor.ts hands them out in the order you travel: home, Pebblebrook, Mulch Hollow, Port Brine and so on
// up to the League), so each list is written in that order too, and follows the story: light and silly at home, the
// first cracks on the coast, serious by Saltlick City, and a race against time in the snow. Each list needs at least
// as many lines as there are of that thing; tests/unit/flavor.test.ts counts them. Lines past the count are spares
// for things added later.

export type FlavorKind = 'tv' | 'shelf' | 'bed' | 'healer' | 'pen' | 'machine' | 'statue' | 'desk' | 'plant' | 'grave' | 'podium';

export const FLAVOR: Record<FlavorKind, string[]> = {
  tv: [
    // your bedroom, then Mom's, then Dozewater, Pebblebrook, Mulch Hollow
    'A show about people buying houses they cannot afford. Riveting.',
    'A cooking show. The host has burned the risotto and is blaming the stove. The stove looks hurt.',
    'The news. Something about interest rates. Then a Nixie that can skateboard. The Nixie gets more airtime.',
    'An ad: "Synergy Lanyard! Know how your Nixie feels, all day, every day!" A Nixie in a lanyard waves. Its smile is slightly too wide.',
    'A dating show. Everyone is crying. It is only the first episode.',
    // Port Brine, Grumble Gulch: the first cracks
    'Local news: "Wild Nixies seen walking into the Sea Cave in single file." The anchor laughs it off. Her co-host does not.',
    'A nature documentary. The narrator pauses over a herd of silent, lanyarded Nixies. "This," he says quietly, "is not normal."',
    // Fogbottom, Saltlick City: serious
    'An ad for Synergy Wellness. A Nixie sits perfectly still while a soft voice says "calm, calm, calm." Its eyes follow nothing at all.',
    'The news, with the sound off. A map of the region, with red spreading out from Saltlick City like spilled wine. The ticker says "SYNERGY: ALL IS WELL."',
    // Cinderhaven, Chillington: the race
    'An emergency broadcast tone, then a list of towns with no wild Nixies left. It is a long list. Cinderhaven is on it.',
    'Static, then the Synergy logo, then a countdown: "THURSDAY BROADCAST: 1 DAY." Under it, smaller: "Stay tuned. Stay calm. Stay."',
    // spares
    'A game show where you win a car by not blinking. The contestant has blinked.',
    'Cartoons. The theme song gets stuck in your head and pays no rent.',
  ],
  shelf: [
    // home, the lab, Dozewater
    'Self-help books. None of them have been opened.',
    'A row of cookbooks. One of them is just called "Toast".',
    'Field notes, forty years of them. The newest is titled "Why Do Nixies Play? (Still Important)".',
    'Encyclopedias from before the internet. Volume S is missing. Nobody knows why.',
    'Romance novels. Every cover has the same shirtless man on a horse. Different horses.',
    'Trent\'s yearbooks. He is on every page. Some pages twice.',
    // Pebblebrook
    'A shelf of board games. Every box is missing exactly one piece.',
    '"How to Win Friends and Influence People." It was due back at the library in 1998.',
    'Tax law, volumes 1 to 12. Volume 13 is just a scream.',
    'Photo albums. Every photo has a thumb in the corner.',
    'Statistics textbooks, annotated in four colours of pen. A sticky note: "Nobody wants the chart."',
    // Mulch Hollow
    'Crossword books, every one done in pen. Show-off.',
    'Travel guides to places nobody in this town has ever been.',
    '"Mindset." "Grit." "Hustle." The shelf looks tired.',
    'Protein cookbooks. Every recipe is "add protein".',
    'Notebooks full of moves Nixies have forgotten. The tutor has not forgotten one.',
    // Port Brine: the first cracks
    'Tide tables. Somebody has circled the days the Nixies stopped coming down to the water.',
    'Fishing magazines. This month\'s comes with a free lanyard taped to the cover. Somebody has cut it in half.',
    'A thesaurus. It is big, large, huge, enormous.',
    'A boat\'s logbook. Every entry ends "Nixies following the boat: lots." The last ten entries say "none".',
    'Snack recipes, sorted by which Nixie liked them best. The newest page says: "Collared ones won\'t eat. Why?"',
    // Grumble Gulch
    'Westerns. In every one, a stranger rides into town and sets things right. Funny how that works.',
    'Maps of the old cattle trails. A new trail is pencilled in: "lanyard herds, heading west".',
    'Knitting books, and half a scarf that has been half a scarf for six years.',
    'Mining safety manuals. One page is dog-eared: "If the canaries go quiet, get out."',
    'Zines. One is called "LANYARDS ARE LEASHES". It is very angry and spelled very well.',
    // Fogbottom
    'Books on meditation. A bookmark sits at "On Stillness". In the margin, in pencil: "This is not what they mean."',
    'Herbal remedies. Nothing on this shelf treats a Nixie that has stopped wanting anything.',
    'Astrology books. Your sign says you will look at a bookshelf today. It is right.',
    'Spell books. The newest has a single page, freshly written: "Unbinding. You will need: scissors. Courage."',
    'Books on the bond between people and Nixies. A line is underlined: "A bond is chosen, every day, by both."',
    // Saltlick City: serious
    'Business books: "Crush It," "Crush It Harder," "Crush It: The Nixie Edition." All by Brock Sterling.',
    'Synergy pamphlets: "Is Your Nixie Underperforming?" Someone has written "IS YOURS?" on every single one.',
    'Bestsellers. Every one is about productivity. Not one is about joy.',
    'Printouts of the Lanyard patent. The inventor\'s name is blacked out. Somebody has written a guess in the margin. It is your name.',
    'Ledgers of "imports." One column says "Lanyards removed: 3." He charges for it. He is the most honest business in town.',
    // Cinderhaven: the race
    'Evacuation maps, pinned up next to the hot sauce.',
    'An empty shelf with a sign: "Sold out of scissors. Ask about bolt cutters."',
    'Volcano safety leaflets. Somebody has written on every one: "Ignore. This is worse."',
    'Rex\'s old wrestling programmes. Under them, a list of every Nixie in Cinderhaven, with a tick by the ones still home. There are very few ticks.',
    'Cookbooks for feeding a crowd. Bookmarked: "For a town that needs it."',
    // Chillington
    'Trail guides north. "Victory Road: three days on foot." Someone has crossed out "three days" and written "tonight".',
    'Books on how avalanches start: one small thing, and then everything, all at once.',
    'Library overflow: books about machines people built and could not stop. The shelf is full.',
    'Vesper\'s reading list for the week: "Patents, Synergy. Patents, Lanyard. Endings, happy (if any)."',
    'Old ski magazines. Tucked inside one, a note: "If the broadcast happens, go to the library. Vesper will know what to do."',
    // Tamer Plateau: the end
    'Programmes for tonight\'s broadcast, "Presented by Synergy." Somebody has torn the last page out of every one.',
    'Biographies of past Champions. Every page is a picture of your mother.',
    'A guestbook for League challengers. Tonight there is room for one more name. You know whose.',
    // spares
    'Mystery novels. The butler did it in all of them. Lazy.',
    'A diary. You do not read it. You are better than that. You read one line. Wow.',
  ],
  bed: [
    'It is not bedtime. It is never bedtime when you want it to be.',
    'A bed so neatly made that you feel judged.',
    'A bed with forty decorative pillows and no room for a person.',
    'A bunk bed. The top bunk has a "NO ADULTS" sign. Fair.',
    // Port Brine onward
    'A bed with a little Nixie bed at the foot of it. The little one has not been slept in for a week.',
    'An unmade bed. The duvet has given up, and so has its owner. A collar sits on the pillow, switched off.',
    'A weighted blanket. It weighs about as much as everything else right now.',
    'A phone glows face down on the pillow. A notification: "Great news! Your Nixie\'s engagement is up 12 percent!"',
    'A bed piled high with spare blankets, for whoever needs one. Half of Cinderhaven has slept here this week.',
    'A neatly made bed nobody has slept in. Everyone here is too busy watching the clock.',
    // spares
    'A waterbed. It sloshes in a way that makes you seasick from here.',
    'A camp bed. It is a bed in the way a hot dog is a sandwich.',
  ],
  healer: [
    // Pebblebrook, Mulch Hollow, Port Brine, Grumble Gulch, Fogbottom, Saltlick, Cinderhaven, Chillington, the Plateau
    'The treat machine. It dispenses treats when Dale presses the button. Dale will not let you press the button.',
    'The treat machine hums a little tune: the jingle from a cereal ad that got banned.',
    'A sign on the treat machine: "Treats are for Nixies. Yes, Gary, that means you."',
    'A new sign on the treat machine: "Treats do not work on collared Nixies. We are still trying."',
    'The treat machine has run all day. The quiet ones won\'t eat. Dale keeps offering anyway, one treat at a time.',
    'The treat machine has a Synergy logo stuck on it. Under the logo, somebody has scratched: "still free."',
    'The treat machine is on its last bag. Dale is rationing. Dale has never rationed anything before.',
    'The treat machine hums all night. Dale says it helps the frightened ones sleep.',
    'The original treat machine. A plaque: "First treat served here, forty years ago." Someone has added: "Not the last."',
    // spares
    'The treat machine smells like warm biscuits and broken dreams.',
    'The treat machine blinks at you. You blink back. A bond is formed.',
  ],
  pen: [
    'The gate of the Play Pen. Something on the other side is squeaking a toy.',
    'Through the Play Pen gate you hear snoring. Many small, smug snores.',
    'A clipboard on the Play Pen gate lists who bit whom today. The list is shorter than it used to be.',
    'Beyond the Play Pen gate, a Nixie is doing parkour. Another sits perfectly still in a lanyard and watches it.',
    'Through the Play Pen gate, a Nixie nudges a collared one, over and over, trying to get it to play.',
    'The Play Pen gate is locked from the inside. A sign: "Safe room. No lanyards past this point."',
    'The Play Pen is full. Every Nixie in town that still plays is in there, hiding.',
    'Through the Play Pen gate, the Nixies are all piled together, for warmth and for something more than warmth.',
    'The Play Pen gate. Every Nixie you have ever left in a Play Pen is in there, waiting to see what you do next.',
    // spares
    'The Play Pen gate smells like a petting zoo that has made peace with itself.',
    'A height chart on the Play Pen gate: "You must be this cute to enter."',
  ],
  machine: [
    'It hums. A sticky note says "DO NOT TURN OFF. EVER. - F."',
    'A machine covered in buttons. One of them is labelled "maybe".',
    // Synergy's tower
    'A rack of servers with thousands of little lights, one for each Lanyard. They blink in time, like breathing.',
    'A terminal labelled "ENGINE: LOCAL NODE". The screen says "OWNER: NONE. OWNER NOT REQUIRED."',
    // spares
    'The machine prints a receipt: "SCAN COMPLETE. RESULT: VIBES." Science.',
    'A sticky note: "If it starts smoking, that is fine. If it starts singing, run."',
  ],
  statue: [
    // Pebblebrook and Mulch Hollow halls
    'A statue of a Nixie. The plaque has worn away.',
    'A statue of a proud Nixie. A real pigeon sits on its head, also proud.',
    'A tiny Nixie on a very large plinth. Overcompensating.',
    'The plaque says "Do not climb the statue." Someone has climbed the statue and left a sock.',
    'A statue of a Nixie flexing. Pure confidence, carved in granite.',
    'The inscription: "Strength. Honour. Snacks." In that order.',
    'A marble Nixie in a heroic pose. The sculptor gave it abs. Nixies do not have abs.',
    'A Nixie carved mid-yawn. The most relatable statue in the region.',
    // Port Brine and Grumble Gulch halls
    'A bronze Nixie. Its nose is shiny from everyone rubbing it for luck. Gross. You rub it too.',
    'A statue wearing a traffic cone. A local tradition, or a local crime.',
    'Carved into the base: "J + M". Then "J + K". Then "J, please stop."',
    'Somebody has hung a little lanyard on this statue as a joke. Nobody in town is laughing any more.',
    'A stern stone Nixie. It seems to be checking whether you wiped your feet.',
    'Water stains make this statue look like it is crying. It is having a week too.',
    'A plaque: "To every Nixie that ran away from a battle. You were right."',
    'A Nixie carved mid-bark. Out here, lately, it is the only one still making any noise.',
    // Fogbottom and Saltlick City halls
    'A statue of a sleeping Nixie. Someone has scratched "same" into the base.',
    'Someone has knitted this statue a little hat. It is winter for statues too.',
    'A Nixie and its tamer, carved together. Someone has left flowers at their feet, the way you would for somebody gone.',
    'An inscription: "Be the tamer your Nixie thinks you are."',
    'The plaque: "Donated by Synergy Solutions LLC." Phyllis has added a sticker: "UNDER AUDIT".',
    'A Nixie carved mid-leap. All the newer statues in this city stand perfectly still.',
    'A Nixie in heroic armour. Historically inaccurate. Today it looks like it might be needed.',
    'The base says "TOUCH FOR GOOD LUCK". You touch it. You are going to need it.',
    // Synergy's executive suite
    'A gold statue of Brock Sterling, holding a Nixie on a lanyard. The Nixie\'s face has been carved blank.',
    'A bronze Nixie with the lanyard cast into the metal, so it can never come off. The plaque: "FOREVER ENGAGED".',
    // Cinderhaven and Chillington halls: the race
    'A statue of a Nixie standing guard at the door. Rex has put a real helmet on it.',
    'A plaque: "Cinderhaven has burned four times. Cinderhaven is still here."',
    'The names of the town\'s missing Nixies are chalked all over this statue\'s base. There is no room left.',
    'A Nixie with its fist raised. Someone has tied a cut lanyard around the fist, like a trophy.',
    'A Nixie reading. Vesper has left a book open on its lap, at the last chapter.',
    'An inscription: "We are what we make. We are also what we unmake."',
    'A very old statue of a Nixie sheltering a smaller one from a storm. It has never looked so new.',
    'A plaque: "Silence in the library. But not in the face of this."',
    // the Hall of Fame
    'A statue of the first Champion\'s Nixie. Next to it, an empty plinth, waiting.',
    'A plaque by the broadcast desk: "Every Champion has protected something. Find out what yours is."',
    // spares
    'A Nixie made of bottle caps. Art, or a very ambitious bin.',
    'A tiny plaque: "Sculpted in one night. Do not look too closely."',
  ],
  desk: [
    // your bedroom, the lab
    'Your old work laptop, still logged in. The screen says "Quarterly Synergies.xls (Not Responding)". Some things never respond.',
    'Dr. Fennimore\'s desk. A coffee ring, a cat hair, and a grant application titled "Why Nixies Play, and Why It Matters".',
    // Synergy Solutions: the lobby
    'A desk with a computer. The screen says "Quarterly Synergies.xls (Not Responding)". The same file you left behind.',
    'An email: "Per my last email, the Engine has raised your quota. Again. Per my next email, it will raise it again."',
    'A help desk ticket: "My Nixie won\'t stop staring at the wall." Status: Working As Intended.',
    'A calendar where every single day is marked "Q4".',
    'A dashboard. In the corner, a number climbs one at a time: NIXIES ONBOARDED. It does not stop while you watch.',
    'A mug that says "World\'s Okayest Employee". Under it, a resignation letter, signed and never sent.',
    'A sticky note: "Don\'t say no in front of the screens."',
    'A drawer of spare Lanyards, still boxed. Each box says "Love, Optimised."',
    'The keyboard is missing its Q key. Whoever sits here has stopped asking questions.',
    'A framed photo of someone\'s Nixie, splashing in a fountain, taken last spring. The frame is face down.',
    'The screensaver: "THE ENGINE THANKS YOU FOR YOUR ENGAGEMENT."',
    // the open office
    'A meeting invite: "Quick sync (3 hours). Attendance mandatory. Attendance monitored."',
    'A performance review, face down. Through the paper: "EMOTIONS PER HOUR: TOO MANY."',
    'A chat window: "does anyone else hear the tower humming at night?" Nobody has replied. It has been read 214 times.',
    'Code on the screen. A comment near the top: "placeholder, fix later." The style is familiar. It is yours.',
    'An org chart. Every box leads up to one at the very top that just says "ENGINE".',
    'A note: "Back in 5 minutes." The note has gone yellow.',
    'A drawer full of Synergy pens. None of them work. Fitting.',
    'A file on the screen: "LANYARD v2: read to write. Approved, B.S." The author field is blank. You remember filling it in.',
    // spares
    'A to-do list: "1. Make a to-do list." It is crossed off. Productive day.',
    'A coffee ring on every document: a map of every bad morning.',
  ],
  plant: [
    // the lab, Dozewater
    'A houseplant. It is thriving. Somebody here has their life together.',
    'A houseplant. It is dying. Somebody here does not have their life together. Relatable.',
    'A fern with a little sign: "Gerald". Hello, Gerald.',
    // Pebblebrook
    'A cactus, watered twice a day, every day. It is drowning politely.',
    'A plastic plant. Someone still waters it. Do not tell them.',
    'A bonsai, trimmed with great care and no clue.',
    'A spider plant with babies dangling off it. It looks exhausted.',
    // Mulch Hollow
    'A rubber plant. A Nixie chewed one leaf and left the rest in protest.',
    'A monstera, the official plant of people who own one nice chair.',
    'A succulent in a mug that says "Plant Mom". It is the only child that calls.',
    'An orchid. It bloomed once, three years ago. Everyone still talks about it.',
    // Port Brine
    'A potted palm, bravely pretending this is a beach.',
    'A plant with googly eyes stuck on it. It looks deeply concerned. It might be right.',
    'A pot of herbs: basil, mint, and something that is definitely not oregano.',
    'An indoor tomato plant with one tomato, guarded like a crown jewel.',
    // Grumble Gulch
    'A cactus. Lately, the happiest thing in town.',
    'Lucky bamboo. Not very lucky. Not very bamboo.',
    'An aloe with a few chunks missing. Somebody here has a sunburn story.',
    'A dried-up plant that has become a very good stick.',
    // Fogbottom
    'A peace lily, wilting. The Care Club has been too busy to water it. Too many quiet Nixies coming in.',
    'A pot of lavender. It smells like a nice hotel you cannot afford.',
    'A flytrap. It has eaten a fly, a crumb and, by the look of it, a small coin.',
    'Someone talks to this plant a lot. Lately they mostly say "I\'m sorry."',
    // Saltlick City
    'A plant labelled "Office morale". It is doing about as well as the office.',
    'A plastic plant with a Synergy sticker on the pot. Even the fake plant has a lanyard.',
    'A snake plant. Unkillable. It has survived three owners, a house party and a merger.',
    'A potted plant with a cigarette butt in it. Somebody told their doctor they quit.',
    // Synergy's tower
    'A plant in the lobby, perfectly green. Too green. It is plastic, and it wears a lanyard.',
    'A plant in a pot that says "GROW OR GO".',
    'A plant with a target taped to it: "+2 LEAVES PER QUARTER". It has no leaves at all.',
    'A pothos trailing all the way to the floor and out of the door. Even the plant is trying to leave.',
    'A small tree in a gold pot, dead for months. Nobody dared tell Brock.',
    'A bonsai kept perfectly in shape by a machine. It has never once been allowed to grow the way it wanted.',
    // Cinderhaven: the race
    'A plant covered in ash. Somebody has wiped every single leaf clean, one at a time.',
    'A sunflower in a pot, facing the door, waiting for the town\'s Nixies to come home.',
    'A potted tree that has outgrown its pot. It needs to move out. You understand completely.',
    'A chilli plant for the hot-sauce stand. The only thing in Cinderhaven still glad to be hot.',
    // Chillington
    'A small potted pine, still dressed for a holiday nobody remembers.',
    'A winter rose under a glass dome. The tag says "Keep it alive until spring." Spring feels very far away.',
    'Ivy has grown over the bookshelves. It seems to be reading everything.',
    'A mint plant that escaped its pot and started a new life in the carpet. Good for it.',
    // Tamer Plateau
    'A plant left here by every challenger who made it this far. There are not many. Tonight there is room for one more.',
    'A seedling in a paper cup, labelled in a child\'s handwriting: "for when it\'s over".',
    // spares
    'A monstera that has eaten a lamp. Nobody mentions it.',
    'A potted rosebush: thorny, beautiful and kind of a lot. Like your ex.',
  ],
  grave: [
    'It reads: "Here lies my free time."',
    'It reads: "He said the berries looked fine."',
    'It reads: "Gone fishing. Forever."',
    'It reads: "Beloved Nixie. Bit everyone. Missed by all."',
    'It reads: "I told you I was ill."',
    'It reads: "Reply all."',
  ],
  podium: [
    // the halls in order, Synergy's suite, then the Hall of Fame
    'A podium. You feel a sudden urge to thank your mother.',
    'A podium with a microphone. You tap it. "Is this thing on?" It is. Everyone heard.',
    'Notes are taped to the podium: "Smile. Pause for applause. Do not mention the incident."',
    'Gum is stuck under the podium. Gum is stuck under every podium.',
    'A glass of water left on the podium. Room temperature. Like your career.',
    'Phyllis\'s audit notes, left on the podium: "Finding 1: they knew. Finding 2: they kept going."',
    'Brock\'s podium. A speech: "Lanyard: the future of feeling." The first draft said "the future of caring." He crossed it out.',
    'The podium where Rex told the town it would not give up its Nixies. The microphone still has a dent from the shouting.',
    'Vesper\'s reading podium. The book on it is a list, in her handwriting, of every town that has gone quiet.',
    'The broadcast podium. The Engine\'s console is built into it, with a slot that would fit your old badge exactly.',
    // spares
    'You practise your victory face at the podium. It needs work.',
    'A step stool behind the podium. The last speaker was very small and very angry.',
  ],
};

/**
 * What the TVs show after you switch the Engine off (flag 'engineOff'), in the same order as the TVs above: the news,
 * the ads and the shows, everywhere, catching up with the good news.
 */
export const FLAVOR_AFTER: Partial<Record<FlavorKind, string[]>> = {
  tv: [
    'A replay of the Thursday broadcast, cutting out right where you pulled the plug. They have shown it eleven times today.',
    'A cooking show. The host is crying into her risotto because her Nixie just stole the parmesan for the first time in months.',
    'The news: "Lanyards fall off all over the region." Then a Nixie that can skateboard. The Nixie still gets more airtime.',
    'The Synergy Lanyard ad, re-cut by somebody: every Nixie in it is shown chewing its lanyard to bits. It is the best ad ever made.',
    'A dating show. Everyone is crying, happily. Their Nixies are chasing each other all over the set.',
    'Local news: "Wild Nixies return to the coast." A fisherman is being bitten, gently, on camera. He is beaming.',
    'The nature documentary. A herd of Nixies piles into a mud hole, shrieking. "This," says the narrator, "is normal." He sounds relieved.',
    'Synergy Wellness is now called "Just A Spa." The new ad is a Nixie in a bath, refusing to get out.',
    'The news map again. The red is gone. The ticker says "SYNERGY: UNDER INVESTIGATION." The anchor is smiling.',
    'A telethon for Cinderhaven. Rex is on the phones. He has hung up on four donors for being too slow.',
    'Chillington local TV: one long shot of the library steps, covered in sleeping Nixies. Nobody has the heart to cut away.',
  ],
};
