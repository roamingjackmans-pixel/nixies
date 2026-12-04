// Family lines 75-124: the hundred Nixies of version 1.1.0, five families to a playstyle (two of three forms, one of
// two, two that stand alone). These are the serious ones: a real creature crossed with an element or a force, the way
// a fire salamander is, with no joke in the name. Every form has a body of its own (src/art/finals/n_*.ts; the
// recipe's plan is the form's name). Same shorthand as lines1.ts.
import { A, L, f, type LineDef } from './linedef';

const BOND = { how: 'bond' as const };
const night = (lv: number): { how: 'night'; lv: number } => ({ how: 'night', lv });
const day = (lv: number): { how: 'day'; lv: number } => ({ how: 'day', lv });

export const LINES_C: LineDef[] = [
  // ---------------------------------------------------------------- Flurry: wind, sparks, sand, sunlight
  L('flurry', 'flurryA', [90, 72, 56, 116, 82, 114], [1, 1, 2], 150, [
    f('Gustlet', 'Fledgling Wind', 'A chick hatched on a sea cliff in a gale. It has never stood on still air, and still water makes it uneasy.',
      A('gustlet', ['#b8c8d8', '#f4f8fc', '#5878a0'], { eyes: 'big', eye: '#3058a0' }), 17),
    f('Squallwing', 'Squall', 'It flies ahead of bad weather and beats its wings in bursts of three. Sailors reef their sails when one passes.',
      A('squallwing', ['#8098b8', '#e8f0f8', '#f0d048'], { eyes: 'fierce', eye: '#f0c030' }), 36),
    f('Tempestrel', 'Storm Petrel', 'A storm follows it as a wake follows a ship. Each wingbeat throws a blade of wind, and it does not tire.',
      A('tempestrel', ['#506890', '#d8e4f0', '#f8e060'], { eyes: 'fierce', eye: '#f8e060' })),
  ]),
  L('flurry', 'flurryB', [62, 118, 58, 70, 60, 142], [1, 1, 1], 190, [
    f('Zapnymph', 'Pond Spark', 'It lives under pond weed and stores the charge of every storm that passes. Its gills tick like a clock.',
      A('zapnymph', ['#58a8a0', '#d8f0e0', '#f8e848'], { eyes: 'bug', eye: '#f8e848' }), 14),
    f('Arcdarter', 'Arc', 'Newly winged. It crosses a pond in a single flash and leaves the smell of rain where it turned.',
      A('arcdarter', ['#3898b8', '#c8f0f8', '#f8e848'], { eyes: 'bug', eye: '#f8f060' }), 32),
    f('Fulgurfly', 'Lightning', 'Four wings of glass and a body that is one long spark. It strikes five times along the path a bolt would take.',
      A('fulgurfly', ['#2868b0', '#b8e8f8', '#f8f080'], { eyes: 'bug', eye: '#f8f8a0' })),
  ]),
  L('flurry', 'flurryA', [56, 126, 66, 34, 88, 118], [1, 1], 190, [
    f('Duneskip', 'Sand Hopper', 'It crosses hot sand in long skips and never lands twice in one place. Its tail writes the wind direction behind it.',
      A('duneskip', ['#e0c088', '#f8ecd0', '#c07838'], { eyes: 'big', eye: '#603818' }), 27),
    f('Sandspinner', 'Sandstorm', 'It turns so fast that the desert rises to turn with it. Travellers find the centre of the storm perfectly calm.',
      A('sandspinner', ['#c89858', '#f0dcb0', '#a05828'], { eyes: 'fierce', eye: '#f8b030' })),
  ]),
  L('flurry', 'flurryB', [48, 62, 48, 112, 78, 150], [1], 75, [
    f('Sunflit', 'Sunbeam', 'It drinks light the way others of its kind drink nectar. At noon it is too bright to look at, and too quick to follow.',
      A('sunflit', ['#f8c838', '#fff4b8', '#e85828'], { eyes: 'big', eye: '#c03818' })),
  ]),
  L('flurry', 'flurryA', [72, 128, 76, 44, 62, 120], [2], 75, [
    f('Galemantis', 'Cutting Wind', 'Its forelimbs are thinner than a leaf and never still. The grass around it lies cut in rings.',
      A('galemantis', ['#78b890', '#d8f0d8', '#3878a0'], { eyes: 'slit', eye: '#f0e058' })),
  ]),

  // ---------------------------------------------------------------- Slugger: quake, magma, magnetism, meteor, thunder
  L('slugger', 'sluggerA', [128, 140, 98, 30, 62, 62], [1, 2, 2], 120, [
    f('Rumblecalf', 'Tremor', 'When it stamps, cups rattle in the next valley. It stamps when it is happy, which is often.',
      A('rumblecalf', ['#a87850', '#e8d0a8', '#685040'], { eyes: 'big', eye: '#503018' }), 20),
    f('Tremorox', 'Aftershock', 'It lowers its head and the ground leans with it. Herds of them have moved the course of rivers.',
      A('tremorox', ['#8c6040', '#d8c098', '#504038'], { eyes: 'angry', eye: '#f0a030' }), 42),
    f('Seismobison', 'Earthquake', 'Old maps mark its grazing land as unstable. One charge splits bedrock, and the crack runs on for a mile after it stops.',
      A('seismobison', ['#70482c', '#c8a878', '#f09030'], { eyes: 'fierce', eye: '#f8a830' })),
  ]),
  L('slugger', 'sluggerB', [98, 150, 110, 60, 50, 48], [1, 2, 2], 120, [
    f('Cindersnap', 'Hot Spring', 'It hatches in the mud of a hot spring and snaps at steam. The inside of its mouth glows like a coal.',
      A('cindersnap', ['#705048', '#f0a050', '#f85820'], { eyes: 'big', eye: '#f8a020' }), 22),
    f('Lavajaw', 'Vent', 'It basks beside open vents. Rain hisses off its back, and its bite leaves a brand.',
      A('lavajaw', ['#584040', '#f08838', '#f8d048'], { eyes: 'slit', eye: '#f8c020' }), 44),
    f('Magmagator', 'Eruption', 'It sleeps in a crater lake with only its eyes above the lava. When the jaw shuts, the mountain answers.',
      A('magmagator', ['#403438', '#f07028', '#f8e060'], { eyes: 'slit', eye: '#f8e040' })),
  ]),
  L('slugger', 'sluggerA', [62, 128, 108, 70, 90, 44], [1, 2], 150, [
    f('Lodebeetle', 'Lodestone', 'Iron filings follow it in a line. It always knows which way is north and cannot be turned from it.',
      A('lodebeetle', ['#506078', '#a8b8c8', '#d84838'], { eyes: 'bead', eye: '#d84838' }), 30),
    f('Magnestag', 'Magnet', 'The field between its horns can lift a cart. It draws its rival in, slowly, and then strikes once.',
      A('magnestag', ['#384860', '#98a8c0', '#e83838'], { eyes: 'fierce', eye: '#f04040' })),
  ]),
  L('slugger', 'sluggerB', [68, 145, 58, 62, 60, 128], [1], 60, [
    f('Meteorhawk', 'Falling Star', 'It climbs until it is a point of light, then folds its wings. What comes down is on fire, and it does not miss twice.',
      A('meteorhawk', ['#6c5078', '#f0d8c0', '#f87830'], { eyes: 'fierce', eye: '#f8b040' })),
  ]),
  L('slugger', 'sluggerA', [125, 112, 85, 88, 78, 40], [2], 60, [
    f('Thunderyak', 'Thunderhead', 'A storm cloud lives in its mane. It walks the high passes alone, and the echo of its step arrives before it does.',
      A('thunderyak', ['#585870', '#c8c8d8', '#f8e060'], { eyes: 'tired', eye: '#f8e060' })),
  ]),

  // ---------------------------------------------------------------- Bulwark: granite, glacier, iron, coral, basalt
  L('bulwark', 'bulwarkA', [108, 104, 160, 40, 78, 38], [2, 3, 4], 120, [
    f('Gravelback', 'Scree', 'Its back is a handful of loose stones that it has not yet grown into. It sleeps in rockfalls and is hard to find there.',
      A('gravelback', ['#a89880', '#e0d4c0', '#787068'], { eyes: 'big', eye: '#584030' }), 22),
    f('Boulderhide', 'Outcrop', 'The stones have knit into plates. Lichen grows on it, and birds nest on the side away from the wind.',
      A('boulderhide', ['#8c8478', '#d0c8b8', '#70a060'], { eyes: 'tired', eye: '#806030' }), 44),
    f('Cragodon', 'Mountain', 'It carries a ridge of granite on its back and a boulder at the end of its tail. It has not been knocked over in living memory.',
      A('cragodon', ['#787478', '#c0bcb8', '#5c9058'], { eyes: 'tired', eye: '#c08830' })),
  ]),
  L('bulwark', 'bulwarkB', [152, 96, 116, 40, 104, 22], [2, 3, 4], 120, [
    f('Floepup', 'Ice Floe', 'It is born on drifting ice and holds on. A pup can ride one floe from the pole to open sea without once falling in.',
      A('floepup', ['#b8d0e0', '#f4f8fc', '#6890b8'], { eyes: 'sparkle', eye: '#305888' }), 20),
    f('Frostusk', 'Pack Ice', 'Its tusks are clear ice and grow a ring each winter. It breaks its own breathing holes and keeps them open for others.',
      A('frostusk', ['#90b0c8', '#e8f4fc', '#4878a8'], { eyes: 'tired', eye: '#284870' }), 40),
    f('Bergwalrus', 'Glacier', 'Nine tenths of it is below the water. Ships have run aground on one and wintered there, and it did not wake.',
      A('bergwalrus', ['#7098b8', '#e0f0fc', '#3868a0'], { eyes: 'tired', eye: '#203860' })),
  ]),
  L('bulwark', 'bulwarkA', [90, 120, 140, 30, 70, 60], [2, 3], 150, [
    f('Oreling', 'Ore', 'It roots for iron as others root for acorns. Its bristles are rusty at the tips and ring when it shakes.',
      A('oreling', ['#906850', '#d8b898', '#b85830'], { eyes: 'big', eye: '#502818' }), 28),
    f('Ferroboar', 'Wrought Iron', 'Its hide has the grain of hammered iron and its tusks hold an edge. It does not charge. It simply does not stop.',
      A('ferroboar', ['#505868', '#a8b0c0', '#c86838'], { eyes: 'angry', eye: '#f08838' })),
  ]),
  L('bulwark', 'bulwarkB', [78, 40, 125, 100, 130, 42], [3], 60, [
    f('Reefwarden', 'Living Reef', 'Coral has grown over it like armour over a knight. It keeps one small stretch of reef, and nothing there goes hungry.',
      A('reefwarden', ['#e87868', '#f8e0c8', '#38a8a0'], { eyes: 'big', eye: '#187870' })),
  ]),
  L('bulwark', 'bulwarkA', [132, 110, 128, 25, 95, 35], [4], 45, [
    f('Basalthorn', 'Basalt', 'Its hide is set in six-sided columns, as cooled lava is. It stands in the surf for days and lets the sea break on it.',
      A('basalthorn', ['#484850', '#9098a0', '#f07030'], { eyes: 'tired', eye: '#f09030' })),
  ]),

  // ---------------------------------------------------------------- Mystic: starlight, aurora, moonlight, time, dream
  L('mystic', 'mysticA', [80, 70, 58, 145, 72, 115], [1, 1, 1], 120, [
    f('Glimkit', 'First Star', 'It is born at dusk, and one star comes out early for it. The tip of its tail shows faintly in the dark.',
      A('glimkit', ['#6068a8', '#e8e8f8', '#f8e890'], { eyes: 'sparkle', eye: '#f8d848' }), 18),
    f('Astrafox', 'Constellation', 'The marks along its side match a constellation. Which one depends on the night that it was born.',
      A('astrafox', ['#4850a0', '#d8dcf8', '#f8e890'], { eyes: 'big', eye: '#f8e060' }), 38),
    f('Nebulafox', 'Nebula', 'Its tails are clouds of dust in which stars are still forming. It walks without sound, and the sky is clearer after it passes.',
      A('nebulafox', ['#383878', '#c8a8e8', '#f8e8a0'], { eyes: 'fierce', eye: '#f8e880' })),
  ]),
  L('mystic', 'mysticB', [118, 40, 100, 130, 100, 48], [1, 1, 2], 120, [
    f('Glowray', 'Shallows', 'It lies flat on the sand of a shallow bay and glows when the tide turns. Children wade out to count them.',
      A('glowray', ['#3890a8', '#d0f4f0', '#78f0c8'], { eyes: 'big', eye: '#184868' }), 24),
    f('Auroray', 'Northern Light', 'On clear nights it leaves the water and swims in the air above it, trailing a ribbon of green light.',
      A('auroray', ['#286890', '#c0f0e8', '#68f0b0'], { eyes: 'big', eye: '#a8f8d8' }), 46),
    f('Borealmanta', 'Aurora', 'The lights in the northern sky are the wake of its wings. It crosses the pole twice a year and is never seen to land.',
      A('borealmanta', ['#203868', '#58e8b0', '#d078f0'], { eyes: 'sleepy', eye: '#a8f8d8' })),
  ]),
  L('mystic', 'mysticA', [88, 45, 72, 112, 118, 75], [1, 1], 150, [
    f('Lunette', 'New Moon', 'A grey chick that only opens its eyes at night. It turns its head to follow the moon across the sky.',
      A('lunette', ['#a8b0c8', '#f0f4fc', '#f8e8a0'], { eyes: 'big', eye: '#f8e070' }), night(30)),
    f('Lunibis', 'Crescent', 'Its bill has the curve of a crescent moon, and it wades where the moon is reflected. The tide waits on it.',
      A('lunibis', ['#e8ecf8', '#7080b8', '#f8e8a0'], { eyes: 'sleepy', eye: '#f8e070' })),
  ]),
  L('mystic', 'mysticB', [100, 35, 120, 135, 85, 30], [2], 45, [
    f('Aeonautilus', 'Deep Time', 'Each chamber of its shell holds a different century. It has outlived the sea it was born in and is in no hurry.',
      A('aeonautilus', ['#e8d8c0', '#b06048', '#58c8d8'], { eyes: 'slit', eye: '#58d8e8' })),
  ]),
  L('mystic', 'mysticA', [120, 65, 60, 108, 80, 72], [1], 75, [
    f('Reveriekoi', 'Dream', 'It swims through the air of a room in which someone is asleep. Whoever it circles wakes rested and remembers nothing.',
      A('reveriekoi', ['#f8f0f0', '#f07858', '#a890e8'], { eyes: 'sleepy', eye: '#8068d0' })),
  ]),

  // ---------------------------------------------------------------- Venom: toxin, spores, acid, rot, nightshade
  L('venom', 'venomA', [80, 70, 85, 115, 90, 70], [1, 2, 2], 150, [
    f('Barbfry', 'Reef Sting', 'A finger long and already striped in warning. It hides among the spines of sea urchins and borrows their manners.',
      A('barbfry', ['#f0e8e0', '#c85040', '#7848a0'], { eyes: 'big', eye: '#402060' }), 19),
    f('Venomfin', 'Barb', 'Every ray of its fins is a hollow needle. It drifts with them spread and waits to be bumped into.',
      A('venomfin', ['#e8d8d0', '#b03838', '#6838a0'], { eyes: 'slit', eye: '#f8d848' }), 39),
    f('Scourgefin', 'Scourge', 'A slow fan of banners, each one tipped in venom. The reef goes quiet around it, and nothing swims above it.',
      A('scourgefin', ['#e0c8c8', '#901830', '#8040b8'], { eyes: 'slit', eye: '#f8e058' })),
  ]),
  L('venom', 'venomB', [95, 50, 100, 100, 105, 45], [1, 2, 2], 190, [
    f('Sporeling', 'Leaf Litter', 'A damp little newt with one pale mushroom growing behind its head. It is not clear which of them is in charge.',
      A('sporeling', ['#788048', '#d8d8a0', '#e0a8c8'], { eyes: 'big', eye: '#383818' }), 18),
    f('Blightnewt', 'Blight', 'Where it has walked the leaves spot and curl. It means no harm by it and walks very little.',
      A('blightnewt', ['#606838', '#c8c888', '#c878b0'], { eyes: 'tired', eye: '#c8d048' }), 36),
    f('Miasmanewt', 'Miasma', 'A grove of fungus has grown along its back and breathes out a slow violet cloud. Old forests keep one at the centre.',
      A('miasmanewt', ['#485030', '#a8b070', '#a858c8'], { eyes: 'tired', eye: '#d8e050' })),
  ]),
  L('venom', 'venomA', [68, 112, 92, 50, 58, 105], [1, 2], 150, [
    f('Etchling', 'Etch', 'It leaves a thin bright line across any stone that it crosses. Cave walls far underground are covered in its writing.',
      A('etchling', ['#c0a848', '#f0e8a0', '#70c048'], { eyes: 'bead', eye: '#283018' }), 29),
    f('Vitriopede', 'Vitriol', 'Forty legs, and each one ends in a drop of acid. It can pass through a locked door, given an afternoon.',
      A('vitriopede', ['#988030', '#e8d880', '#88d838'], { eyes: 'angry', eye: '#a8f040' })),
  ]),
  L('venom', 'venomB', [118, 118, 88, 45, 70, 56], [2], 60, [
    f('Mirekomodo', 'Rot', 'It bites once and then follows at a walk, for days if it must. The swamp it lives in has no other large animals.',
      A('mirekomodo', ['#586048', '#a8a878', '#98a838'], { eyes: 'slit', eye: '#d8c838' })),
  ]),
  L('venom', 'venomA', [92, 48, 58, 128, 104, 45], [1], 75, [
    f('Gloamloris', 'Nightshade', 'It moves a hand in the time it takes to draw a breath. The berries it eats would stop a horse, and it shares them in its bite.',
      A('gloamloris', ['#584868', '#d8c8d8', '#6830a0'], { eyes: 'wide', eye: '#f8a830' })),
  ]),

  // ---------------------------------------------------------------- Spiker: static, sun, frost, bramble, coral
  L('spiker', 'spikerA', [76, 78, 120, 110, 66, 70], [1, 2, 3], 150, [
    f('Bristlepup', 'Static', 'Its quills stand up before a storm and crackle when it is stroked. It is very fond of being stroked.',
      A('bristlepup', ['#786858', '#e8dcc8', '#f8e048'], { eyes: 'sparkle', eye: '#483018' }), 20),
    f('Sparkquill', 'Spark', 'Each quill carries a charge and lets it go at a touch. In the dark it can be heard before it is seen.',
      A('sparkquill', ['#605048', '#d8ccb8', '#f8e048'], { eyes: 'angry', eye: '#f8e048' }), 40),
    f('Thunderquill', 'Lightning Rod', 'It climbs to high ground in a storm and raises every quill. Lightning has struck the same one a hundred times.',
      A('thunderquill', ['#483c40', '#c8c0b8', '#f8f070'], { eyes: 'fierce', eye: '#f8f070' })),
  ]),
  L('spiker', 'spikerB', [100, 112, 132, 40, 88, 48], [1, 2, 3], 150, [
    f('Barblet', 'Hot Sand', 'It drinks through its skin by standing in the morning dew. Every thorn on its back casts a shadow longer than it is.',
      A('barblet', ['#d8a868', '#f8e8c0', '#b05830'], { eyes: 'big', eye: '#582818' }), 21),
    f('Dunespine', 'Dune', 'It buries itself to the eyes at noon. The second head on its neck is false, and it is the one that gets bitten.',
      A('dunespine', ['#c89050', '#f0d8a8', '#a04828'], { eyes: 'tired', eye: '#f0b838' }), day(40)),
    f('Sunthorn', 'Noon', 'Its thorns have the colour of the sun at noon and nearly the heat. Nothing in the desert casts a shadow near it.',
      A('sunthorn', ['#b87838', '#f8d880', '#f85820'], { eyes: 'fierce', eye: '#f8d040' })),
  ]),
  L('spiker', 'spikerA', [88, 70, 125, 60, 118, 34], [2, 3], 150, [
    f('Rimeburr', 'Hoarfrost', 'It wakes each morning covered in frost and does not shake it off. By midwinter it is more ice than animal.',
      A('rimeburr', ['#a89888', '#f0ece8', '#a8d8f0'], { eyes: 'sparkle', eye: '#385878' }), 30),
    f('Hoarspine', 'Icicle', 'Spines of clear ice the length of an arm, and a nose that is always warm. It digs for ants beneath the snow.',
      A('hoarspine', ['#807478', '#e8f0f8', '#88c8f0'], { eyes: 'tired', eye: '#4878a8' })),
  ]),
  L('spiker', 'spikerB', [92, 122, 94, 56, 70, 96], [3], 60, [
    f('Briarhart', 'Bramble', 'Its antlers are living bramble and flower in spring. No hunter has followed one into a thicket and been glad of it.',
      A('briarhart', ['#806850', '#e8dcc0', '#58904c'], { eyes: 'fierce', eye: '#b02848' })),
  ]),
  L('spiker', 'spikerA', [110, 60, 140, 70, 100, 20], [3], 75, [
    f('Crownstar', 'Thorn Crown', 'A star with a hundred spines and as many arms as it pleases. It crosses the reef a hand a day and is not interrupted.',
      A('crownstar', ['#b04870', '#f0a8b8', '#f8d858'], { eyes: 'bead', eye: '#f8e060' })),
  ]),

  // ---------------------------------------------------------------- Nurturer: spring water, dawn, moss, hearth, rain
  L('nurturer', 'nurturerA', [150, 60, 90, 85, 110, 28], [2, 2, 3], 150, [
    f('Dewcalf', 'Dew', 'It is found at first light in wet grass, rolled into a ball. The dew on its back is always clean enough to drink.',
      A('dewcalf', ['#98b8c0', '#e8f4f0', '#78c8a0'], { eyes: 'sparkle', eye: '#305860' }), 22),
    f('Brookcow', 'Brook', 'It grazes the beds of clear streams. Water that has passed over its back runs sweet for a mile.',
      A('brookcow', ['#80a0b0', '#d8ece8', '#60b888'], { eyes: 'happy', eye: '#284858' }), 42),
    f('Wellmanatee', 'Wellspring', 'A spring rises wherever it rests for a season. Villages are built around the places where it has slept.',
      A('wellmanatee', ['#6c8ca0', '#d0e8e8', '#58c8b0'], { eyes: 'happy', eye: '#204050' })),
  ]),
  L('nurturer', 'nurturerB', [92, 55, 70, 118, 105, 85], [2, 2, 3], 120, [
    f('Lumicygnet', 'First Light', 'A grey chick that glows a little at sunrise. It will not be coaxed out of the reeds before then.',
      A('lumicygnet', ['#c0c0c8', '#f8f4e8', '#f8c870'], { eyes: 'sparkle', eye: '#483828' }), BOND),
    f('Dawnswan', 'Daybreak', 'Its feathers hold the colour of the hour that it was fledged. It sings once a day, at dawn, and the frost lifts.',
      A('dawnswan', ['#f8e8e0', '#f8b890', '#f8d068'], { eyes: 'big', eye: '#a84828' }), 40),
    f('Solaceswan', 'Solace', 'It lands beside the sick and the tired and folds a wing over them. By morning it has gone, and so has the fever.',
      A('solaceswan', ['#fcf8f0', '#f8c8a0', '#f8d868'], { eyes: 'happy', eye: '#c05830' })),
  ]),
  L('nurturer', 'nurturerA', [140, 110, 100, 40, 65, 50], [2, 3], 120, [
    f('Mosscub', 'Moss', 'Moss takes root in its fur in its first spring. It naps on the north side of trees and is mistaken for a stump.',
      A('mosscub', ['#806848', '#e0d0b0', '#70a850'], { eyes: 'sparkle', eye: '#382818' }), 32),
    f('Grovebear', 'Old Growth', 'A stand of saplings grows along its back, and it tends them. The forest is thicker wherever it has passed the winter.',
      A('grovebear', ['#6c5438', '#d0c098', '#5c9848'], { eyes: 'tired', eye: '#402810' })),
  ]),
  L('nurturer', 'nurturerB', [68, 40, 60, 128, 84, 110], [2], 75, [
    f('Hearthdove', 'Ember', 'Its breast glows like banked coals and never burns what it touches. One will keep a cold house warm through a winter.',
      A('hearthdove', ['#e8dcd0', '#f08040', '#f8d058'], { eyes: 'happy', eye: '#803018' })),
  ]),
  L('nurturer', 'nurturerA', [100, 72, 78, 100, 100, 62], [3], 60, [
    f('Raincrane', 'Rain', 'It dances before rain, and farmers say the rain comes to watch. Its crest lies flat in dry years.',
      A('raincrane', ['#e8f0f4', '#5880a8', '#e84858'], { eyes: 'big', eye: '#283848' })),
  ]),

  // ---------------------------------------------------------------- Berserker: maelstrom, wildfire, wrath, ash, ice
  L('berserker', 'berserkerA', [120, 138, 60, 70, 52, 90], [1, 1, 2], 120, [
    f('Riptooth', 'Riptide', 'It is born with every tooth it will need and has started to use them. It swims against the current as a matter of principle.',
      A('riptooth', ['#6888a0', '#e8f0f0', '#d84848'], { eyes: 'angry', eye: '#182838' }), 23),
    f('Frenzyfin', 'Undertow', 'A scratch on its own side is enough to set it off. It circles faster as it tires, and it does not stop to rest.',
      A('frenzyfin', ['#507088', '#d8e8ec', '#e03838'], { eyes: 'angry', eye: '#f04040' }), 43),
    f('Maelshark', 'Maelstrom', 'The sea turns where it swims. It has dragged down ships for the sake of the splash, and its own wounds only make it faster.',
      A('maelshark', ['#385068', '#c8dce4', '#e82838'], { eyes: 'fierce', eye: '#f83838' })),
  ]),
  L('berserker', 'berserkerB', [95, 118, 60, 112, 70, 75], [1, 1, 2], 150, [
    f('Sootwhelp', 'Brushfire', 'It is black to the ears from rolling in old campfires. When it sneezes, sparks come out, and it is delighted.',
      A('sootwhelp', ['#403838', '#e8d8c8', '#f87828'], { eyes: 'big', eye: '#f89028' }), 20),
    f('Blazedevil', 'Blaze', 'Its scream starts fires. It runs with them down the hillside, well ahead of the smoke.',
      A('blazedevil', ['#302c30', '#d8c8b8', '#f86020'], { eyes: 'angry', eye: '#f8a020' }), 40),
    f('Infernodevil', 'Wildfire', 'It burns from the shoulders back and pays no mind to it. A forest is ash by the time it has finished being angry.',
      A('infernodevil', ['#282428', '#c8b8a8', '#f84818'], { eyes: 'fierce', eye: '#f8c028' })),
  ]),
  L('berserker', 'berserkerA', [92, 128, 105, 30, 95, 50], [1, 2], 150, [
    f('Spitekit', 'Grudge', 'It is small, and it has noticed. It remembers every slight and has started a list.',
      A('spitekit', ['#484850', '#e8e4e0', '#d83848'], { eyes: 'angry', eye: '#d83848' }), 30),
    f('Wrathbadger', 'Wrath', 'Venom does not slow it and neither does pain. It has been seen to walk out of a lion\'s mouth and turn round.',
      A('wrathbadger', ['#38383c', '#e0dcd8', '#e02838'], { eyes: 'fierce', eye: '#f03040' })),
  ]),
  L('berserker', 'berserkerB', [88, 132, 80, 55, 50, 112], [2], 60, [
    f('Ashmandrill', 'Ashfall', 'Its mane is the grey of a spent volcano and its face the red of a live one. It beats the ground before a charge, and the ground smokes.',
      A('ashmandrill', ['#787478', '#d8d4d0', '#e83828'], { eyes: 'fierce', eye: '#f8c030' })),
  ]),
  L('berserker', 'berserkerA', [115, 155, 75, 30, 45, 85], [2], 45, [
    f('Glaciersaber', 'Ice Age', 'Two fangs of blue ice, each as long as a forearm. It came down from the glacier one winter and has not forgiven the thaw.',
      A('glaciersaber', ['#c8d8e8', '#f8fcfc', '#58a0e0'], { eyes: 'fierce', eye: '#58b0f0' })),
  ]),

  // ---------------------------------------------------------------- Trickster: shadow, light, mirage, flash, wisp
  L('trickster', 'tricksterA', [95, 125, 62, 40, 80, 118], [1, 1, 1], 150, [
    f('Shadekit', 'Shade', 'A kitten that is darker than the shadow it sits in. It is usually found by its eyes, which it has not learned to shut.',
      A('shadekit', ['#484060', '#a898c0', '#f8d848'], { eyes: 'big', eye: '#f8d848' }), 18),
    f('Duskprowl', 'Dusk', 'It hunts in the hour when shadows are longest and steps from one to the next. Its paws never touch lit ground.',
      A('duskprowl', ['#383050', '#9080b0', '#f8c838'], { eyes: 'slit', eye: '#f8c838' }), night(38)),
    f('Umbralynx', 'Umbra', 'It casts no shadow, because it is one. A lantern held up to it shows only the far wall and two patient eyes.',
      A('umbralynx', ['#282038', '#7868a8', '#f8e048'], { eyes: 'slit', eye: '#f8e048' })),
  ]),
  L('trickster', 'tricksterB', [78, 50, 80, 120, 95, 97], [1, 1, 1], 150, [
    f('Huelet', 'Tint', 'It is the colour of whatever it saw last. A startled one runs through all of them at once.',
      A('huelet', ['#f0a8b8', '#f8f0e8', '#78c8e8'], { eyes: 'big', eye: '#284868' }), 20),
    f('Prismcuttle', 'Prism', 'Light that falls on it comes off in bands. It talks with others of its kind in colour, and seems to lie a good deal.',
      A('prismcuttle', ['#c890d0', '#f0e8f8', '#68d8c8'], { eyes: 'slit', eye: '#f8e058' }), 40),
    f('Mirrorcuttle', 'Mirror', 'Its skin shows you the sea behind it, or yourself, or nothing. By the time you have decided which, it is elsewhere.',
      A('mirrorcuttle', ['#a8b8d0', '#f0f8fc', '#e870c0'], { eyes: 'slit', eye: '#f8e870' })),
  ]),
  L('trickster', 'tricksterA', [72, 95, 58, 95, 62, 128], [1, 1], 150, [
    f('Hazepup', 'Heat Haze', 'On hot days it shimmers at the edges. It has found that this gets it out of trouble and now does it on purpose.',
      A('hazepup', ['#e0b878', '#f8ecd0', '#e87840'], { eyes: 'big', eye: '#603018' }), 28),
    f('Miragejackal', 'Mirage', 'Travellers see it standing by water that is not there. The real one is behind them, going through the packs.',
      A('miragejackal', ['#d09850', '#f8e4b8', '#58b8d8'], { eyes: 'slit', eye: '#58c8e8' })),
  ]),
  L('trickster', 'tricksterB', [55, 125, 45, 90, 45, 140], [1], 75, [
    f('Glintfisher', 'Flash', 'A flash on the river is all that is seen of it. It is back on its branch with the fish before the ripple starts.',
      A('glintfisher', ['#2890c8', '#f8a048', '#f8f8f8'], { eyes: 'bead', eye: '#181828' })),
  ]),
  L('trickster', 'tricksterA', [100, 70, 60, 100, 70, 115], [1], 75, [
    f('Wispferret', 'Marsh Light', 'It carries a pale flame at the end of its tail and leads travellers across the marsh. Where to is up to the ferret.',
      A('wispferret', ['#d8d0c0', '#f8f8f0', '#78e8d0'], { eyes: 'happy', eye: '#285850' })),
  ]),

  // ---------------------------------------------------------------- Saboteur: omen, frost, drought, the deep, eclipse
  L('saboteur', 'saboteurA', [80, 75, 70, 125, 85, 95], [1, 2, 2], 150, [
    f('Omenling', 'Omen', 'A black chick that stares at one thing at a time. Whatever it stares at tends to break within the week.',
      A('omenling', ['#383848', '#787890', '#b848c8'], { eyes: 'big', eye: '#c058d8' }), 18),
    f('Hexcrow', 'Hex', 'It leaves a single feather where bad luck is due. People have moved house over one.',
      A('hexcrow', ['#2c2c3c', '#686880', '#a838c0'], { eyes: 'slit', eye: '#c850e0' }), night(42)),
    f('Dirgeraven', 'Dirge', 'Its call is three low notes, and it is heard only once by anyone. Armies have turned back at the sound of it.',
      A('dirgeraven', ['#20202c', '#585878', '#9828b8'], { eyes: 'fierce', eye: '#d060f0' })),
  ]),
  L('saboteur', 'saboteurB', [75, 110, 95, 90, 80, 75], [1, 2, 2], 150, [
    f('Chillspin', 'First Frost', 'It spins its first web on the coldest night of autumn. The frost on a window in the morning is its work.',
      A('chillspin', ['#a8c8e0', '#f0f8fc', '#5888c0'], { eyes: 'bead', eye: '#183868' }), 22),
    f('Frostweaver', 'Frost', 'Its silk is a thread of ice that numbs whatever it holds. It mends its web each night and adds a room.',
      A('frostweaver', ['#88b0d0', '#e8f4fc', '#4070b0'], { eyes: 'bead', eye: '#f04858' }), 42),
    f('Winterwidow', 'Deep Winter', 'A whole valley can lie under its web by midwinter. Whatever walks in slows, and stiffens, and waits for spring.',
      A('winterwidow', ['#6890b8', '#e0f0fc', '#d83858'], { eyes: 'bead', eye: '#f83858' })),
  ]),
  L('saboteur', 'saboteurA', [105, 108, 72, 60, 75, 80], [1, 2], 150, [
    f('Parchick', 'Dry Wind', 'It hatches in the driest week of the year. The egg is left in the open, since nothing else is about to want it.',
      A('parchick', ['#c8b090', '#f0e4d0', '#d86848'], { eyes: 'big', eye: '#582818' }), 30),
    f('Droughtwing', 'Drought', 'Wells sink where its shadow passes. It circles above the weakest of a herd and has all the time in the world.',
      A('droughtwing', ['#8c7458', '#e8d8b8', '#d04830'], { eyes: 'tired', eye: '#f8c038' })),
  ]),
  L('saboteur', 'saboteurB', [110, 60, 90, 120, 80, 35], [2], 60, [
    f('Abyssangler', 'The Deep', 'The one light in a mile of black water is its lure. Those that follow it cannot afterwards tell up from down.',
      A('abyssangler', ['#283048', '#586088', '#78f0e0'], { eyes: 'wide', eye: '#78f0e0' })),
  ]),
  L('saboteur', 'saboteurA', [90, 125, 75, 70, 60, 95], [2], 60, [
    f('Eclipsehyena', 'Eclipse', 'A ring of light stands behind its head where the sun ought to be. At its laugh the day dims and courage goes with it.',
      A('eclipsehyena', ['#484050', '#b8a8a0', '#f8c848'], { eyes: 'fierce', eye: '#f8d048' })),
  ]),
];
