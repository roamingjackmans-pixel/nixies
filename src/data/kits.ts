// Move kits: what a family of Nixies knows at the start and learns as it levels. Every line of Nixies uses one kit
// (plus a signature move for a few). Two kits per playstyle keep same-style Nixies from being copies of each other.

export interface Kit {
  start: string[];
  learn: [number, string][];
}

const k = (start: string[], ...learn: [number, string][]): Kit => ({ start, learn });

export const KITS: Record<string, Kit> = {
  flurryA: k(['bonk', 'pitterpat', 'nibbles', 'getgoing', 'brace'], [7, 'scamper'], [11, 'slaphappy'], [15, 'scratchfest'], [19, 'extrahelping'], [23, 'onetwothree'], [27, 'snowball'], [31, 'rhythm'], [35, 'drumroll'], [40, 'zoomies'], [45, 'pecksalot'], [50, 'stampede'], [56, 'grandfinale'], [62, 'tickles']),
  flurryB: k(['patpat', 'pitterpat', 'scamper', 'getgoing', 'stinkeye'], [7, 'nibbles'], [11, 'snowball'], [15, 'slaphappy'], [19, 'pecksalot'], [23, 'extrahelping'], [27, 'scratchfest'], [32, 'doubletime'], [36, 'drumroll'], [41, 'rhythm'], [46, 'zoomies'], [52, 'tickles'], [58, 'stampede']),
  sluggerA: k(['bonk', 'wallop', 'windup', 'cheapshot', 'brace'], [8, 'bigbonk'], [12, 'flex'], [16, 'haymaker'], [20, 'canopener'], [24, 'bodycheck'], [28, 'nogginknock'], [32, 'suplex'], [36, 'holdthat'], [40, 'truegrit'], [45, 'closingtime'], [50, 'piledriver'], [55, 'anvildrop'], [62, 'thebigone']),
  sluggerB: k(['bonk', 'wallop', 'cheapshot', 'peptalk', 'catnap'], [7, 'windup'], [12, 'bodycheck'], [16, 'flex'], [20, 'haymaker'], [25, 'canopener'], [30, 'closingtime'], [34, 'suplex'], [39, 'truegrit'], [44, 'holdthat'], [50, 'anvildrop'], [56, 'piledriver'], [62, 'thebigone']),
  bulwarkA: k(['bonk', 'hunker', 'standfirm', 'shieldbash', 'catnap'], [8, 'thickskin'], [13, 'bellyflop'], [17, 'waititout'], [21, 'brickwall'], [25, 'mirrorpolish'], [29, 'landslide'], [33, 'fortify'], [38, 'immovable'], [43, 'bunker'], [48, 'doorslam'], [54, 'sitonit']),
  bulwarkB: k(['glint', 'hunker', 'standfirm', 'shieldbash', 'stinkeye'], [8, 'mirrorpolish'], [12, 'waititout'], [16, 'bellyflop'], [20, 'thickskin'], [24, 'brickwall'], [28, 'shakeitoff'], [32, 'fortify'], [37, 'landslide'], [42, 'immovable'], [47, 'doorslam'], [53, 'bunker'], [58, 'sitonit']),
  mysticA: k(['glint', 'glimmer', 'hum', 'manabolt', 'brace'], [9, 'bigidea'], [13, 'deepthought'], [17, 'starfall'], [21, 'ward'], [25, 'braindrain'], [29, 'mindspike'], [33, 'overthink'], [37, 'nova'], [42, 'prismray'], [48, 'moonbeam'], [55, 'supernova']),
  mysticB: k(['glint', 'manabolt', 'hum', 'stinkeye', 'catnap'], [8, 'glimmer'], [12, 'starfall'], [16, 'bigidea'], [20, 'braindrain'], [24, 'deepthought'], [28, 'ward'], [32, 'prismray'], [36, 'mindspike'], [41, 'nova'], [46, 'overthink'], [52, 'moonbeam'], [58, 'supernova']),
  venomA: k(['bonk', 'sting', 'sneeze', 'scamper', 'brace'], [8, 'biteybite'], [12, 'fester'], [16, 'numbinglick'], [20, 'aftertaste'], [24, 'miasma'], [28, 'needlerain'], [32, 'popit'], [37, 'goopwave'], [42, 'slowburn'], [48, 'lastbite'], [55, 'plagueparty']),
  venomB: k(['glint', 'spittake', 'sneeze', 'stinkeye', 'catnap'], [8, 'sting'], [12, 'aftertaste'], [16, 'fester'], [20, 'biteybite'], [24, 'miasma'], [28, 'goopwave'], [32, 'popit'], [37, 'slowburn'], [42, 'needlerain'], [48, 'plagueparty'], [55, 'lastbite']),
  spikerA: k(['bonk', 'bristle', 'prickle', 'quillup', 'catnap'], [8, 'pincushion'], [12, 'cactusstance'], [16, 'barbedhug'], [20, 'rightback'], [24, 'thickskin'], [28, 'urchinroll'], [32, 'spite'], [36, 'donttouch'], [41, 'splinter'], [46, 'needleburst'], [52, 'hugofdoom'], [58, 'brambleslam']),
  spikerB: k(['patpat', 'bristle', 'prickle', 'brace', 'stinkeye'], [8, 'quillup'], [12, 'rightback'], [16, 'pincushion'], [20, 'cactusstance'], [24, 'barbedhug'], [28, 'donttouch'], [32, 'urchinroll'], [37, 'spite'], [42, 'needleburst'], [48, 'brambleslam'], [54, 'hugofdoom']),
  nurturerA: k(['glint', 'snuggle', 'lullaby', 'smooch', 'brace'], [8, 'clingyhug'], [12, 'freshlinens'], [16, 'cozyblanket'], [20, 'heartfeltslam'], [24, 'bloom'], [28, 'therethere'], [32, 'toughlove'], [36, 'teatime'], [41, 'grouphug'], [46, 'potluck'], [52, 'bearhug'], [58, 'goodnight']),
  nurturerB: k(['bonk', 'snuggle', 'smooch', 'lullaby', 'stinkeye'], [8, 'cozyblanket'], [12, 'clingyhug'], [16, 'heartfeltslam'], [20, 'freshlinens'], [24, 'toughlove'], [28, 'therethere'], [32, 'grouphug'], [37, 'bloom'], [42, 'teatime'], [47, 'bearhug'], [53, 'potluck'], [58, 'goodnight']),
  berserkerA: k(['bonk', 'tantrum', 'seered', 'faceplant', 'scamper'], [8, 'lastgasp'], [12, 'allin'], [16, 'adrenaline'], [20, 'thrashabout'], [24, 'nogginknock'], [28, 'soreloser'], [32, 'nottoday'], [36, 'goferal'], [41, 'primalscream'], [46, 'blindfury'], [52, 'rampage'], [58, 'meltdown']),
  berserkerB: k(['patpat', 'tantrum', 'faceplant', 'peptalk', 'catnap'], [8, 'seered'], [12, 'thrashabout'], [16, 'lastgasp'], [20, 'adrenaline'], [24, 'allin'], [28, 'nottoday'], [32, 'soreloser'], [37, 'primalscream'], [42, 'goferal'], [47, 'rampage'], [53, 'blindfury'], [58, 'meltdown']),
  tricksterA: k(['bonk', 'quickjab', 'shufflestep', 'duck', 'scamper'], [8, 'zipzap'], [12, 'blur'], [16, 'yoink'], [20, 'tagyoureit'], [24, 'doubletime'], [28, 'sleightofpaw'], [32, 'ambush'], [36, 'lapthem'], [40, 'aceup'], [44, 'decoy'], [49, 'smokebomb'], [54, 'blink'], [60, 'madeyoulook']),
  tricksterB: k(['glint', 'quickjab', 'shufflestep', 'duck', 'stinkeye'], [8, 'zipzap'], [12, 'tagyoureit'], [16, 'blur'], [20, 'doubletime'], [24, 'yoink'], [28, 'aceup'], [32, 'sleightofpaw'], [36, 'decoy'], [40, 'ambush'], [45, 'lapthem'], [50, 'blink'], [55, 'smokebomb'], [60, 'madeyoulook']),
  saboteurA: k(['bonk', 'trip', 'heckle', 'rust', 'catnap'], [8, 'unravel'], [12, 'wardrobe'], [16, 'loosenscrews'], [20, 'wetblanket'], [24, 'kneecap'], [28, 'pileon'], [32, 'confiscate'], [36, 'paperjam'], [40, 'burstbubble'], [45, 'gaslight'], [50, 'demolition'], [56, 'audit']),
  saboteurB: k(['glint', 'unravel', 'heckle', 'trip', 'stinkeye'], [8, 'rust'], [12, 'gaslight'], [16, 'wardrobe'], [20, 'wetblanket'], [24, 'jinx'], [28, 'paperjam'], [32, 'confiscate'], [36, 'kneecap'], [40, 'burstbubble'], [45, 'loosenscrews'], [50, 'audit'], [56, 'demolition']),
};
