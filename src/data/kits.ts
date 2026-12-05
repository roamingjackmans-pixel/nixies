// Move kits: what a family of Nixies knows at the start and learns as it levels. Every line of Nixies uses one kit
// (plus a move of its own: SIG_OF). Four kits per playstyle keep same-style Nixies from being copies of each other,
// and each family learns its kit's moves a level or two earlier or later than the next (species.ts jitter).

export interface Kit {
  start: string[];
  learn: [number, string][];
}

const k = (start: string[], ...learn: [number, string][]): Kit => ({ start, learn });

// A wild or tamer's Nixie fields its three newest attacks and two newest utility moves (species.ts, movesAt), so
// the order below is tuned for that: at any level the deck has the style's engine and something to spend it on.
export const KITS: Record<string, Kit> = {
  flurryA: k(['bonk', 'pitterpat', 'nibbles', 'brace', 'getgoing'], [8, 'slaphappy'], [12, 'extrahelping'], [16, 'scratchfest'], [21, 'onetwothree'], [26, 'snowball'], [30, 'rhythm'], [34, 'drumroll'], [39, 'pecksalot'], [44, 'zoomies'], [50, 'stampede'], [56, 'grandfinale'], [62, 'tickles']),
  flurryB: k(['patpat', 'pitterpat', 'scamper', 'stinkeye', 'getgoing'], [7, 'nibbles'], [11, 'snowball'], [15, 'slaphappy'], [19, 'extrahelping'], [23, 'pecksalot'], [28, 'scratchfest'], [32, 'doubletime'], [36, 'drumroll'], [41, 'rhythm'], [46, 'zoomies'], [52, 'tickles'], [58, 'stampede']),
  sluggerA: k(['bonk', 'wallop', 'cheapshot', 'brace', 'windup'], [9, 'bigbonk'], [13, 'flex'], [17, 'haymaker'], [22, 'canopener'], [27, 'bodycheck'], [32, 'suplex'], [36, 'holdthat'], [41, 'truegrit'], [46, 'closingtime'], [51, 'piledriver'], [56, 'anvildrop'], [62, 'thebigone']),
  sluggerB: k(['bonk', 'wallop', 'cheapshot', 'peptalk', 'catnap'], [7, 'windup'], [12, 'bigbonk'], [16, 'flex'], [20, 'haymaker'], [25, 'canopener'], [30, 'closingtime'], [34, 'suplex'], [39, 'holdthat'], [44, 'truegrit'], [50, 'anvildrop'], [56, 'piledriver'], [62, 'thebigone']),
  bulwarkA: k(['bonk', 'shieldbash', 'catnap', 'hunker', 'standfirm'], [9, 'thickskin'], [14, 'bellyflop'], [18, 'brickwall'], [23, 'waititout'], [28, 'landslide'], [31, 'bunker'], [34, 'doorslam'], [38, 'fortify'], [43, 'immovable'], [54, 'sitonit']),
  bulwarkB: k(['glint', 'shieldbash', 'stinkeye', 'hunker', 'standfirm'], [8, 'mirrorpolish'], [13, 'bellyflop'], [17, 'waititout'], [21, 'thickskin'], [26, 'brickwall'], [30, 'landslide'], [35, 'fortify'], [37, 'doorslam'], [41, 'immovable'], [52, 'bunker'], [57, 'sitonit']),
  mysticA: k(['glimmer', 'manabolt', 'bigidea', 'brace', 'hum'], [9, 'starfall'], [13, 'deepthought'], [17, 'braindrain'], [21, 'overthink'], [25, 'nova'], [29, 'ward'], [33, 'mindspike'], [38, 'prismray'], [43, 'moonbeam'], [49, 'supernova']),
  mysticB: k(['glint', 'manabolt', 'bigidea', 'stinkeye', 'hum'], [8, 'glimmer'], [12, 'starfall'], [16, 'deepthought'], [20, 'braindrain'], [24, 'ward'], [28, 'mindspike'], [33, 'prismray'], [38, 'nova'], [43, 'overthink'], [48, 'moonbeam'], [54, 'supernova']),
  venomA: k(['bonk', 'sting', 'spittake', 'brace', 'sneeze'], [8, 'biteybite'], [12, 'fester'], [16, 'aftertaste'], [20, 'numbinglick'], [24, 'miasma'], [28, 'needlerain'], [32, 'popit'], [37, 'goopwave'], [42, 'slowburn'], [48, 'lastbite'], [55, 'plagueparty']),
  venomB: k(['glint', 'spittake', 'sting', 'stinkeye', 'sneeze'], [8, 'aftertaste'], [12, 'fester'], [16, 'biteybite'], [20, 'miasma'], [24, 'goopwave'], [28, 'popit'], [33, 'needlerain'], [38, 'slowburn'], [43, 'lastbite'], [49, 'plagueparty']),
  spikerA: k(['bonk', 'prickle', 'catnap', 'quillup', 'bristle'], [8, 'pincushion'], [12, 'cactusstance'], [16, 'rightback'], [20, 'barbedhug'], [25, 'donttouch'], [29, 'urchinroll'], [33, 'spite'], [38, 'splinter'], [43, 'needleburst'], [50, 'brambleslam'], [56, 'hugofdoom']),
  spikerB: k(['patpat', 'prickle', 'stinkeye', 'brace', 'bristle'], [8, 'quillup'], [12, 'rightback'], [16, 'pincushion'], [20, 'cactusstance'], [24, 'barbedhug'], [28, 'donttouch'], [32, 'urchinroll'], [37, 'spite'], [42, 'needleburst'], [48, 'brambleslam'], [54, 'hugofdoom']),
  nurturerA: k(['glint', 'smooch', 'brace', 'lullaby', 'snuggle'], [8, 'clingyhug'], [12, 'cozyblanket'], [17, 'heartfeltslam'], [21, 'therethere'], [25, 'toughlove'], [30, 'bloom'], [34, 'teatime'], [39, 'grouphug'], [45, 'bearhug'], [51, 'potluck'], [58, 'goodnight']),
  nurturerB: k(['bonk', 'smooch', 'stinkeye', 'lullaby', 'snuggle'], [8, 'cozyblanket'], [12, 'clingyhug'], [16, 'heartfeltslam'], [20, 'freshlinens'], [24, 'toughlove'], [28, 'therethere'], [33, 'bloom'], [37, 'grouphug'], [42, 'teatime'], [47, 'bearhug'], [53, 'potluck'], [58, 'goodnight']),
  berserkerA: k(['bonk', 'tantrum', 'faceplant', 'catnap', 'seered'], [9, 'lastgasp'], [13, 'adrenaline'], [17, 'thrashabout'], [22, 'allin'], [27, 'nottoday'], [31, 'soreloser'], [36, 'goferal'], [41, 'primalscream'], [46, 'blindfury'], [52, 'rampage'], [58, 'meltdown']),
  berserkerB: k(['patpat', 'tantrum', 'faceplant', 'peptalk', 'catnap'], [8, 'seered'], [12, 'lastgasp'], [16, 'thrashabout'], [20, 'adrenaline'], [25, 'allin'], [29, 'nottoday'], [33, 'soreloser'], [37, 'primalscream'], [42, 'goferal'], [47, 'rampage'], [53, 'blindfury'], [58, 'meltdown']),
  tricksterA: k(['scamper', 'quickjab', 'blur', 'duck', 'shufflestep'], [13, 'yoink'], [17, 'decoy'], [21, 'zipzap'], [24, 'tagyoureit'], [27, 'ambush'], [30, 'doubletime'], [37, 'aceup'], [42, 'lapthem'], [47, 'sleightofpaw'], [52, 'blink'], [57, 'smokebomb'], [62, 'madeyoulook']),
  tricksterB: k(['scamper', 'zipzap', 'blur', 'duck', 'shufflestep'], [12, 'tagyoureit'], [16, 'yoink'], [20, 'decoy'], [26, 'ambush'], [29, 'aceup'], [36, 'doubletime'], [40, 'lapthem'], [45, 'sleightofpaw'], [50, 'blink'], [55, 'smokebomb'], [60, 'madeyoulook']),
  saboteurA: k(['bonk', 'trip', 'rust', 'catnap', 'heckle'], [8, 'unravel'], [12, 'wardrobe'], [16, 'nitpick'], [20, 'loosenscrews'], [24, 'pileon'], [28, 'confiscate'], [32, 'kneecap'], [36, 'wetblanket'], [41, 'burstbubble'], [46, 'demolition'], [51, 'gaslight'], [56, 'audit']),
  saboteurB: k(['glint', 'unravel', 'trip', 'stinkeye', 'heckle'], [8, 'rust'], [12, 'gaslight'], [18, 'jinx'], [22, 'wardrobe'], [26, 'nitpick'], [30, 'paperjam'], [34, 'kneecap'], [38, 'loosenscrews'], [43, 'burstbubble'], [46, 'audit'], [50, 'wetblanket'], [56, 'demolition']),
  // 1.1.0: two more kits a style, with the new moves of luck (aim, blinding, critical hits) mixed in
  flurryC: k(['patpat', 'flutterkick', 'pitterpat', 'squint', 'getgoing'], [8, 'nibbles'], [12, 'hailofblows'], [16, 'eyesonprize'], [20, 'slaphappy'], [25, 'whirlwind'], [29, 'extrahelping'], [33, 'peppering'], [38, 'rhythm'], [43, 'drumroll'], [49, 'stormofblows'], [55, 'stampede'], [61, 'tickles']),
  flurryD: k(['bonk', 'flutterkick', 'scamper', 'zeroin', 'getgoing'], [7, 'pitterpat'], [11, 'nibbles'], [15, 'hailofblows'], [19, 'sandkick'], [23, 'onetwothree'], [27, 'whirlwind'], [31, 'eyesonprize'], [35, 'pecksalot'], [40, 'peppering'], [45, 'zoomies'], [51, 'stormofblows'], [57, 'grandfinale']),
  sluggerC: k(['bonk', 'bullrush', 'cheapshot', 'squint', 'sizeup'], [8, 'wallop'], [12, 'windup'], [16, 'crackback'], [20, 'haymaker'], [24, 'flex'], [28, 'groundpound'], [33, 'deepfocus'], [37, 'suplex'], [42, 'truegrit'], [47, 'knockout'], [53, 'anvildrop'], [60, 'thebigone']),
  sluggerD: k(['bonk', 'wallop', 'luckyswing', 'brace', 'sizeup'], [7, 'bullrush'], [11, 'windup'], [15, 'bigbonk'], [19, 'crackback'], [23, 'flex'], [27, 'canopener'], [31, 'groundpound'], [35, 'holdthat'], [40, 'piledriver'], [45, 'deepfocus'], [50, 'knockout'], [57, 'anvildrop']),
  bulwarkC: k(['bonk', 'shieldbash', 'sandkick', 'headdown', 'standfirm'], [8, 'bedrock'], [12, 'bellyflop'], [16, 'thickskin'], [20, 'shouldercharge'], [24, 'waititout'], [28, 'rockfall'], [32, 'dustcloud'], [36, 'doorslam'], [40, 'fortify'], [45, 'tremor'], [51, 'immovable'], [57, 'sitonit']),
  bulwarkD: k(['glint', 'shieldbash', 'catnap', 'headdown', 'hunker'], [8, 'standfirm'], [12, 'shouldercharge'], [16, 'mirrorpolish'], [20, 'bedrock'], [24, 'bellyflop'], [28, 'brickwall'], [32, 'rockfall'], [36, 'dustcloud'], [40, 'doorslam'], [45, 'bunker'], [50, 'tremor'], [56, 'sitonit']),
  mysticC: k(['glimmer', 'pinpoint', 'manabolt', 'squint', 'hum'], [8, 'bigidea'], [12, 'glare'], [16, 'thirdeye'], [20, 'braindrain'], [24, 'starshower'], [28, 'deepthought'], [32, 'mindspike'], [36, 'foresight'], [40, 'prismray'], [45, 'comet'], [51, 'moonbeam'], [57, 'supernova']),
  mysticD: k(['glint', 'pinpoint', 'bigidea', 'brace', 'thirdeye'], [8, 'manabolt'], [12, 'starfall'], [16, 'glare'], [20, 'hum'], [24, 'nova'], [28, 'starshower'], [32, 'ward'], [36, 'foresight'], [41, 'prismray'], [46, 'comet'], [52, 'supernova']),
  venomC: k(['bonk', 'sting', 'spittake', 'inkspray', 'sneeze'], [8, 'venomfang'], [12, 'fester'], [16, 'toxicmist'], [20, 'biteybite'], [24, 'aftertaste'], [28, 'acidrain'], [32, 'miasma'], [36, 'goopwave'], [41, 'popit'], [46, 'blight'], [52, 'lastbite'], [58, 'plagueparty']),
  venomD: k(['glint', 'spittake', 'venomfang', 'brace', 'inkspray'], [7, 'sneeze'], [11, 'sting'], [15, 'toxicmist'], [19, 'numbinglick'], [23, 'fester'], [27, 'acidrain'], [31, 'needlerain'], [35, 'slowburn'], [40, 'goopwave'], [45, 'blight'], [51, 'lastbite']),
  spikerC: k(['bonk', 'prickle', 'squint', 'caltrops', 'bristle'], [8, 'quillvolley'], [12, 'bramblepatch'], [16, 'pincushion'], [20, 'cactusstance'], [24, 'barbedhug'], [28, 'spikeslam'], [32, 'donttouch'], [36, 'splinter'], [41, 'needleburst'], [46, 'ironmaiden'], [52, 'spite'], [58, 'brambleslam']),
  spikerD: k(['patpat', 'prickle', 'quillvolley', 'brace', 'caltrops'], [8, 'bristle'], [12, 'rightback'], [16, 'bramblepatch'], [20, 'pincushion'], [24, 'quillup'], [28, 'urchinroll'], [32, 'cactusstance'], [36, 'spikeslam'], [41, 'needleburst'], [47, 'hugofdoom'], [53, 'ironmaiden']),
  nurturerC: k(['glint', 'smooch', 'warmmilk', 'lullaby', 'snuggle'], [8, 'kindlight'], [12, 'clingyhug'], [16, 'eyedrops'], [20, 'heartfeltslam'], [24, 'cozyblanket'], [28, 'mamabear'], [32, 'bloom'], [36, 'therethere'], [41, 'sanctuary'], [46, 'bearhug'], [52, 'grouphug'], [58, 'goodnight']),
  nurturerD: k(['bonk', 'smooch', 'kindlight', 'brace', 'warmmilk'], [8, 'snuggle'], [12, 'clingyhug'], [16, 'freshlinens'], [20, 'toughlove'], [24, 'eyedrops'], [28, 'mamabear'], [32, 'teatime'], [36, 'bloom'], [41, 'potluck'], [46, 'bearhug'], [52, 'sanctuary']),
  berserkerC: k(['bonk', 'tantrum', 'swingwildly', 'catnap', 'seered'], [8, 'faceplant'], [12, 'bloodlust'], [16, 'savagebite'], [20, 'thrashabout'], [24, 'allin'], [28, 'seethe'], [32, 'soreloser'], [36, 'nottoday'], [41, 'primalscream'], [46, 'berserk'], [52, 'blindfury'], [58, 'meltdown']),
  berserkerD: k(['patpat', 'swingwildly', 'tantrum', 'zeroin', 'catnap'], [8, 'savagebite'], [12, 'seered'], [16, 'lastgasp'], [20, 'bloodlust'], [24, 'thrashabout'], [28, 'allin'], [32, 'seethe'], [36, 'soreloser'], [41, 'goferal'], [46, 'berserk'], [52, 'rampage']),
  tricksterC: k(['scamper', 'quickjab', 'lowblow', 'pocketsand', 'shufflestep'], [12, 'blur'], [16, 'smokemirrors'], [20, 'yoink'], [24, 'deadeye'], [28, 'ambush'], [32, 'misdirection'], [36, 'aceup'], [41, 'lapthem'], [46, 'vanishingact'], [51, 'sleightofpaw'], [56, 'blink']),
  tricksterD: k(['scamper', 'zipzap', 'blur', 'duck', 'pocketsand'], [11, 'lowblow'], [15, 'shufflestep'], [19, 'tagyoureit'], [23, 'smokemirrors'], [27, 'misdirection'], [31, 'deadeye'], [36, 'doubletime'], [41, 'lapthem'], [46, 'vanishingact'], [52, 'smokebomb'], [58, 'blink']),
  saboteurC: k(['bonk', 'trip', 'misprint', 'catnap', 'evileye'], [8, 'rust'], [12, 'smudgelens'], [16, 'nitpick'], [20, 'wardrobe'], [24, 'pileon'], [28, 'redherring'], [32, 'hex'], [36, 'kneecap'], [41, 'confiscate'], [46, 'demolition'], [52, 'blackout'], [58, 'audit']),
  saboteurD: k(['glint', 'unravel', 'misprint', 'stinkeye', 'evileye'], [8, 'trip'], [12, 'heckle'], [16, 'smudgelens'], [20, 'jinx'], [24, 'paperjam'], [28, 'hex'], [32, 'redherring'], [36, 'kneecap'], [41, 'gaslight'], [46, 'audit'], [52, 'blackout']),
};

/**
 * 1.1.0: every family has a move of its own (the owner's rule: at least one only it can learn), by its first form.
 * It learns it a few levels after its last evolution (species.ts sigLevel). The starters and the Good Boys have
 * theirs in their lines (LineDef.sig).
 */
export const SIG_OF: Record<string, string> = {
  Peepsqueak: 'peckorder', Larvalous: 'hivemind', Nibblit: 'gnawgnaw', Jabbit: 'rabbitpunch', Piranhappy: 'feedingfrenzy',
  Tarantapper: 'tapdance', Ottermatic: 'otterauto', Gustlet: 'galeforce', Zapnymph: 'chainlightning', Duneskip: 'sandblast',
  Sunflit: 'sunbeams', Galemantis: 'cuttingwind',
  Knuckub: 'bearknuckles', Pinchkin: 'crusherclaw', Lambam: 'batteringram', Joeyjab: 'pouchpunch', Shrimpact: 'snapshot',
  Haymoose: 'antlerclash', Hippowham: 'hippoflop', Rumblecalf: 'faultline', Cindersnap: 'magmajaws', Lodebeetle: 'lodestone',
  Meteorhawk: 'meteorstrike', Thunderyak: 'stormhorns',
  Shyell: 'hideinshell', Pebbuddy: 'rolldownhill', Tortea: 'steep', Scarabble: 'dungball', Sheepish: 'woolwall',
  Purrloaf: 'loafabout', Vaultoise: 'vaultdoor', Gravelback: 'tailclub', Floepup: 'packice', Oreling: 'ironcharge',
  Reefwarden: 'livingreef', Basalthorn: 'basaltcolumn',
  Wickid: 'candleinthedark', Bookwurm: 'cramsession', Jellybeam: 'glowsting', Sparkit: 'foxfire', Owlchemist: 'transmute',
  Cosmole: 'blackhole', Glimkit: 'starlight', Glowray: 'aurora', Lunette: 'moonphase', Aeonautilus: 'deeptime',
  Reveriekoi: 'daydream',
  Ocelattle: 'rattlebite', Polliwart: 'toadtoxin', Hisskid: 'dramahiss', Odorable: 'stinkbomb', Sluggish: 'slimetrail',
  Scornpion: 'scornsting', Huffenpuff: 'hotair', Barbfry: 'spinebarrage', Sporeling: 'sporecloud', Etchling: 'acidetch', Mirekomodo: 'septicbite',
  Gloamloris: 'nightshade',
  Hedgehug: 'pricklyhug', Cactuddle: 'needlewall', Urchild: 'spinewheel', Rosebuddy: 'thornwhip', Geckouch: 'spikedtail',
  Burrito: 'wrapitup', Pangopine: 'scaleshot', Bristlepup: 'staticquills', Barblet: 'noondaysun', Rimeburr: 'hoarfrost',
  Briarhart: 'bramblecharge', Crownstar: 'crownofthorns',
  Alpacuddle: 'fluffup', Fawnd: 'doeeyes', Chickpea: 'motherhen', Koalaby: 'eucalyptus', Capybuddy: 'hotspring',
  Sloothe: 'slowdance', Casserowl: 'homecooking', Dewcalf: 'springwater', Lumicygnet: 'dawnchorus', Mosscub: 'mossmaul',
  Hearthdove: 'hearthglow', Raincrane: 'raindance',
  Wolverwhine: 'mauling', Goosebump: 'honkattack', Chihuahuh: 'anklebiter', Hamgry: 'hangrychomp', Tantrumpet: 'stomp',
  Cockadoodoom: 'dawnofdoom', Riptooth: 'bloodinwater', Sootwhelp: 'wildfire', Spitekit: 'grudgematch',
  Ashmandrill: 'ashfall', Glaciersaber: 'glacierfang',
  Rascoon: 'fivefinger', Peckpocket: 'shinything', Wheeasel: 'weaselout', Camoleon: 'blendin', Dingbat: 'nightflight',
  Mocktopus: 'inkcloud', Shadekit: 'shadowstep', Huelet: 'prismflash', Hazepup: 'mirage', Glintfisher: 'glintdive',
  Wispferret: 'willowisp',
  Meowlice: 'hairball', Ingrat: 'chewwires', Mothball: 'mothdust', Squabble: 'pigeonhole', Weevilish: 'borethrough',
  Redtapeworm: 'paperwork', Scapegoat: 'passtheblame', Omenling: 'illomen', Chillspin: 'frostbite', Parchick: 'drought',
  Abyssangler: 'thelure', Eclipsehyena: 'eclipse',
};
