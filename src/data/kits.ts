// Move kits: what a family of Nixies knows at the start and learns as it levels. Every line of Nixies uses one kit
// (plus a signature move for a few). Two kits per playstyle keep same-style Nixies from being copies of each other.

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
  bulwarkA: k(['bonk', 'shieldbash', 'catnap', 'hunker', 'standfirm'], [9, 'thickskin'], [14, 'bellyflop'], [18, 'brickwall'], [23, 'waititout'], [28, 'landslide'], [31, 'bunker'], [36, 'fortify'], [42, 'immovable'], [47, 'doorslam'], [54, 'sitonit']),
  bulwarkB: k(['glint', 'shieldbash', 'stinkeye', 'hunker', 'standfirm'], [8, 'mirrorpolish'], [13, 'bellyflop'], [17, 'waititout'], [21, 'thickskin'], [26, 'brickwall'], [30, 'landslide'], [35, 'fortify'], [40, 'immovable'], [45, 'doorslam'], [52, 'bunker'], [57, 'sitonit']),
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
  tricksterA: k(['bonk', 'quickjab', 'scamper', 'duck', 'shufflestep'], [8, 'blur'], [13, 'yoink'], [17, 'decoy'], [21, 'zipzap'], [25, 'tagyoureit'], [29, 'doubletime'], [33, 'ambush'], [37, 'aceup'], [42, 'lapthem'], [47, 'sleightofpaw'], [52, 'blink'], [57, 'smokebomb'], [62, 'madeyoulook']),
  tricksterB: k(['glint', 'zipzap', 'scamper', 'duck', 'shufflestep'], [8, 'quickjab'], [12, 'tagyoureit'], [16, 'blur'], [20, 'decoy'], [24, 'yoink'], [28, 'aceup'], [32, 'ambush'], [36, 'doubletime'], [40, 'lapthem'], [45, 'sleightofpaw'], [50, 'blink'], [55, 'smokebomb'], [60, 'madeyoulook']),
  saboteurA: k(['bonk', 'trip', 'rust', 'catnap', 'heckle'], [8, 'unravel'], [12, 'wardrobe'], [16, 'nitpick'], [20, 'loosenscrews'], [24, 'pileon'], [28, 'confiscate'], [32, 'kneecap'], [36, 'wetblanket'], [41, 'burstbubble'], [46, 'demolition'], [51, 'gaslight'], [56, 'audit']),
  saboteurB: k(['glint', 'unravel', 'trip', 'stinkeye', 'heckle'], [8, 'rust'], [12, 'gaslight'], [18, 'jinx'], [22, 'wardrobe'], [26, 'nitpick'], [30, 'paperjam'], [34, 'kneecap'], [38, 'loosenscrews'], [43, 'burstbubble'], [46, 'audit'], [50, 'wetblanket'], [56, 'demolition']),
};
