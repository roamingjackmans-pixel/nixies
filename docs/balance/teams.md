# The best teams of each playstyle

Level 50, best AI on both sides. Every team is picked for what it is: the candidates (see the top of tests/sim/teams.sim.ts) each play the same 48 random opponents, and the one that wins most is the team. All of it is done 3 times over, each time with its own random picks and battles, and the win rates are the average of the 3 (each run's own in brackets; the teams are listed one line a run). Phys / spec / mixed after a name: its Attack or its Sp. Atk is 20% or more above the other, or neither. The target (owner, 2026-12-11): each style's team of four and its best pair between -15% and +25% of the average, that is 42.5% to 62.5%.

## Four of a style

100 battles per pairing.

| Style | Win rate | Relative to average | Teams |
| :- | -: | -: | :- |
| Bulwark | 53.4% (56, 49, 56) | +7% | Armadillord (phys), Escargoliath (mixed), Boulderdash (phys), Cragodon (phys)<br>Ferroboar (phys), Cragodon (phys), Escargoliath (mixed), Basalthorn (phys)<br>Scarabulk (phys), Cragodon (phys), Armadillord (phys), Boulderdash (phys) |
| Spiker | 52.7% (52, 55, 51) | +5% | Pangopine (phys), Cactastrophe (mixed), Briarhart (phys), Quillotine (phys)<br>Sunthorn (phys), Crownstar (mixed), Cactastrophe (mixed), Briarhart (phys)<br>Hoarspine (phys), Cactastrophe (mixed), Crownstar (mixed), Pangopine (phys) |
| Flurry | 52.2% (58, 46, 53) | +4% | Ottermatic (phys), Gnawty (phys), Sandspinner (phys), Tempestrel (spec)<br>Tempestrel (spec), Piranhavoc (phys), Buzzkill (phys), Ottermatic (phys)<br>Gnawty (phys), Sandspinner (phys), Buzzkill (phys), Ottermatic (phys) |
| Slugger | 51.6% (42, 57, 55) | +3% | Batteram (phys), Hippowham (phys), Seismobison (phys), Magmagator (phys)<br>Batteram (phys), Hippowham (phys), Kangaruin (phys), Meteorhawk (phys)<br>Magmagator (phys), Batteram (phys), Mantislam (phys), Unbearable (phys) |
| Mystic | 51.4% (52, 37, 66) | +3% | Reveriekoi (spec), Chandelich (spec), Nebulafox (spec), Mothematics (spec)<br>Mothematics (spec), Reveriekoi (spec), Kitsunova (spec), Chandelich (spec)<br>Chandelich (spec), Nebulafox (spec), Borealmanta (mixed), Axolunar (spec) |
| Nurturer | 51.1% (58, 59, 36) | +2% | Solaceswan (spec), Endeerment (mixed), Wellmanatee (mixed), Raincrane (spec)<br>Llamazing (spec), Solaceswan (spec), Slothario (phys), Wellmanatee (mixed)<br>Hearthdove (spec), Endeerment (mixed), Grovebear (phys), Raincrane (spec) |
| Venom | 50.5% (43, 58, 50) | +1% | Cobraguar (mixed), Hisstrionic (spec), Slimeball (spec), Vitriopede (phys)<br>Bufoon (spec), Cobraguar (mixed), Hisstrionic (spec), Stankenstein (mixed)<br>Miasmanewt (spec), Stankenstein (mixed), Bufoon (spec), Scornpion (phys) |
| Berserker | 46.2% (40, 48, 51) | -8% | Maelshark (phys), Hamageddon (phys), Glaciersaber (phys), Gandemonium (mixed)<br>Hamageddon (phys), Maelshark (phys), Tantrumpet (phys), Ashmandrill (phys)<br>Tantrumpet (phys), Infernodevil (mixed), Cockadoodoom (phys), Wolverrage (phys) |
| Saboteur | 46.0% (56, 39, 44) | -8% | Dirgeraven (spec), Eclipsehyena (mixed), Catastrophe (mixed), Redtapeworm (spec)<br>Dirgeraven (spec), Catastrophe (mixed), Droughtwing (phys), Coodetat (phys)<br>Redtapeworm (spec), Catastrophe (mixed), Dirgeraven (spec), Scapegoat (phys) |
| Trickster | 44.9% (43, 52, 39) | -10% | Kleptocoon (phys), Glintfisher (mixed), Polecatapult (phys), Acrobat (phys)<br>Polecatapult (phys), Acrobat (phys), Kleptocoon (phys), Wispferret (spec)<br>Wispferret (spec), Acrobat (phys), Kleptocoon (phys), Mirrorcuttle (spec) |

Each style against each other (the row's wins, %):

| | Flurr | Slugg | Bulwa | Mysti | Venom | Spike | Nurtu | Berse | Trick | Sabot |
| :- | -: | -: | -: | -: | -: | -: | -: | -: | -: | -: |
| Flurry | - | 59 | 5 | 53 | 71 | 1 | 85 | 67 | 82 | 47 |
| Slugger | 41 | - | 55 | 51 | 71 | 81 | 59 | 46 | 1 | 60 |
| Bulwark | 95 | 45 | - | 42 | 34 | 56 | 46 | 47 | 74 | 41 |
| Mystic | 47 | 49 | 58 | - | 65 | 70 | 58 | 59 | 10 | 46 |
| Venom | 29 | 29 | 66 | 35 | - | 94 | 2 | 56 | 92 | 53 |
| Spiker | 99 | 19 | 44 | 30 | 6 | - | 98 | 49 | 83 | 45 |
| Nurturer | 15 | 41 | 54 | 42 | 98 | 2 | - | 31 | 79 | 99 |
| Berserker | 33 | 54 | 53 | 41 | 44 | 51 | 69 | - | 34 | 36 |
| Trickster | 18 | 99 | 26 | 90 | 8 | 17 | 21 | 66 | - | 58 |
| Saboteur | 53 | 40 | 59 | 54 | 47 | 55 | 1 | 64 | 42 | - |

## Two and two

Every pair of styles, its own best two of each, against every other pair: 40 battles per pairing (1760 battles a team a run).

### Each style, over the nine teams it is half of

| Style | Average win rate | Relative to average | Best partner | Worst partner |
| :- | -: | -: | :- | :- |
| Saboteur | 56.0% | +12% | Mystic 61.9% | Venom 49.2% |
| Venom | 52.6% | +5% | Bulwark 64.3% | Slugger 45.9% |
| Bulwark | 51.2% | +2% | Venom 64.3% | Berserker 40.1% |
| Flurry | 50.4% | +1% | Berserker 63.6% | Mystic 40.8% |
| Spiker | 49.5% | -1% | Bulwark 60.0% | Mystic 39.5% |
| Nurturer | 48.9% | -2% | Mystic 63.9% | Trickster 30.3% |
| Slugger | 48.7% | -3% | Saboteur 60.7% | Mystic 32.8% |
| Mystic | 47.9% | -4% | Nurturer 63.9% | Slugger 32.8% |
| Trickster | 47.5% | -5% | Saboteur 59.9% | Nurturer 30.3% |
| Berserker | 47.4% | -5% | Flurry 63.6% | Trickster 35.7% |

### All 45 teams, strongest first

| # | Team | Win rate | Relative to average | Nixies |
| -: | :- | -: | -: | :- |
| 1 | Bulwark + Venom | 64.3% (65, 64, 63) | +29% | Bergwalrus (phys), Purrloaf (mixed), Cobraguar (mixed), Mirekomodo (phys)<br>Cragodon (phys), Armadillord (phys), Cobraguar (mixed), Bufoon (spec)<br>Basalthorn (phys), Boulderdash (phys), Miasmanewt (spec), Cobraguar (mixed) |
| 2 | Mystic + Nurturer | 63.9% (62, 61, 68) | +28% | Axolunar (spec), Borealmanta (mixed), Solaceswan (spec), Capybarista (mixed)<br>Chandelich (spec), Borealmanta (mixed), Hearthdove (spec), Capybarista (mixed)<br>Axolunar (spec), Borealmanta (mixed), Solaceswan (spec), Hearthdove (spec) |
| 3 | Flurry + Berserker | 63.6% (67, 60, 64) | +27% | Sandspinner (phys), Buzzkill (phys), Cockadoodoom (phys), Glaciersaber (phys)<br>Sandspinner (phys), Squirrage (phys), Wolverrage (phys), Glaciersaber (phys)<br>Piranhavoc (phys), Sandspinner (phys), Tantrumpet (phys), Ashmandrill (phys) |
| 4 | Mystic + Saboteur | 61.9% (64, 59, 63) | +24% | Owlchemist (spec), Nebulafox (spec), Bureaucrat (mixed), Motheaten (spec)<br>Borealmanta (mixed), Axolunar (spec), Winterwidow (phys), Abyssangler (spec)<br>Borealmanta (mixed), Chandelich (spec), Dirgeraven (spec), Abyssangler (spec) |
| 5 | Slugger + Saboteur | 60.7% (67, 52, 63) | +21% | Hippowham (phys), Seismobison (phys), Droughtwing (phys), Winterwidow (phys)<br>Seismobison (phys), Unbearable (phys), Weevildoer (phys), Coodetat (phys)<br>Batteram (phys), Seismobison (phys), Weevildoer (phys), Scapegoat (phys) |
| 6 | Nurturer + Saboteur | 60.3% (65, 57, 59) | +21% | Wellmanatee (mixed), Capybarista (mixed), Winterwidow (phys), Motheaten (spec)<br>Endeerment (mixed), Capybarista (mixed), Motheaten (spec), Eclipsehyena (mixed)<br>Wellmanatee (mixed), Endeerment (mixed), Redtapeworm (spec), Abyssangler (spec) |
| 7 | Bulwark + Spiker | 60.0% (52, 68, 60) | +20% | Boulderdash (phys), Ferroboar (phys), Sunthorn (phys), Iguanope (phys)<br>Cragodon (phys), Scarabulk (phys), Pangopine (phys), Cactastrophe (mixed)<br>Boulderdash (phys), Basalthorn (phys), Cactastrophe (mixed), Briarhart (phys) |
| 8 | Trickster + Saboteur | 59.9% (59, 58, 62) | +20% | Kleptocoon (phys), Mirrorcuttle (spec), Motheaten (spec), Dirgeraven (spec)<br>Wispferret (spec), Umbralynx (mixed), Motheaten (spec), Redtapeworm (spec)<br>Miragejackal (mixed), Wispferret (spec), Redtapeworm (spec), Motheaten (spec) |
| 9 | Spiker + Trickster | 59.0% (61, 57, 58) | +18% | Cactastrophe (mixed), Pangopine (phys), Kleptocoon (phys), Mirrorcuttle (spec)<br>Pangopine (phys), Crownstar (mixed), Kleptocoon (phys), Mirrorcuttle (spec)<br>Crownstar (mixed), Quillotine (phys), Corvillain (spec), Umbralynx (mixed) |
| 10 | Mystic + Venom | 58.3% (51, 63, 61) | +17% | Axolunar (spec), Reveriekoi (spec), Miasmanewt (spec), Bufoon (spec)<br>Borealmanta (mixed), Chandelich (spec), Miasmanewt (spec), Cobraguar (mixed)<br>Borealmanta (mixed), Axolunar (spec), Mirekomodo (phys), Cobraguar (mixed) |
| 11 | Slugger + Berserker | 56.5% (54, 54, 62) | +13% | Hippowham (phys), Mantislam (phys), Hamageddon (phys), Infernodevil (mixed)<br>Seismobison (phys), Haymoose (phys), Ashmandrill (phys), Infernodevil (mixed)<br>Batteram (phys), Hippowham (phys), Infernodevil (mixed), Tantrumpet (phys) |
| 12 | Bulwark + Saboteur | 56.1% (49, 60, 59) | +12% | Basalthorn (phys), Cragodon (phys), Winterwidow (phys), Droughtwing (phys)<br>Cragodon (phys), Basalthorn (phys), Dirgeraven (spec), Winterwidow (phys)<br>Cragodon (phys), Basalthorn (phys), Winterwidow (phys), Dirgeraven (spec) |
| 13 | Flurry + Slugger | 56.0% (57, 56, 55) | +12% | Piranhavoc (phys), Tempestrel (spec), Hippowham (phys), Batteram (phys)<br>Gnawty (phys), Ottermatic (phys), Unbearable (phys), Seismobison (phys)<br>Gnawty (phys), Piranhavoc (phys), Clobster (phys), Mantislam (phys) |
| 14 | Flurry + Bulwark | 54.7% (50, 63, 51) | +9% | Gnawty (phys), Tarantapper (phys), Boulderdash (phys), Ferroboar (phys)<br>Gnawty (phys), Sandspinner (phys), Boulderdash (phys), Cragodon (phys)<br>Pecktacular (phys), Squirrage (phys), Bergwalrus (phys), Boulderdash (phys) |
| 15 | Flurry + Saboteur | 54.0% (59, 46, 56) | +8% | Pecktacular (phys), Sandspinner (phys), Eclipsehyena (mixed), Scapegoat (phys)<br>Squirrage (phys), Tempestrel (spec), Bureaucrat (mixed), Scapegoat (phys)<br>Gnawty (phys), Squirrage (phys), Scapegoat (phys), Droughtwing (phys) |
| 16 | Slugger + Nurturer | 53.9% (49, 57, 55) | +8% | Unbearable (phys), Batteram (phys), Grovebear (phys), Capybarista (mixed)<br>Magmagator (phys), Unbearable (phys), Motherclucker (phys), Endeerment (mixed)<br>Unbearable (phys), Meteorhawk (phys), Motherclucker (phys), Capybarista (mixed) |
| 17 | Spiker + Nurturer | 53.6% (59, 58, 43) | +7% | Crownstar (mixed), Iguanope (phys), Capybarista (mixed), Wellmanatee (mixed)<br>Pangopine (phys), Crownstar (mixed), Solaceswan (spec), Wellmanatee (mixed)<br>Quillotine (phys), Iguanope (phys), Wellmanatee (mixed), Grovebear (phys) |
| 18 | Venom + Nurturer | 53.3% (48, 49, 63) | +7% | Bufoon (spec), Mirekomodo (phys), Casserowl (spec), Endeerment (mixed)<br>Slimeball (spec), Mirekomodo (phys), Solaceswan (spec), Wellmanatee (mixed)<br>Mirekomodo (phys), Miasmanewt (spec), Wellmanatee (mixed), Capybarista (mixed) |
| 19 | Venom + Trickster | 52.6% (60, 51, 47) | +5% | Mirekomodo (phys), Cobraguar (mixed), Mocktopus (spec), Wispferret (spec)<br>Bufoon (spec), Mirekomodo (phys), Umbralynx (mixed), Corvillain (spec)<br>Miasmanewt (spec), Bufoon (spec), Mocktopus (spec), Shameleon (mixed) |
| 20 | Bulwark + Trickster | 52.5% (52, 54, 51) | +5% | Cragodon (phys), Bergwalrus (phys), Polecatapult (phys), Kleptocoon (phys)<br>Cragodon (phys), Armadillord (phys), Wispferret (spec), Polecatapult (phys)<br>Cragodon (phys), Boulderdash (phys), Shameleon (mixed), Kleptocoon (phys) |
| 21 | Venom + Berserker | 52.1% (62, 50, 45) | +4% | Bufoon (spec), Cobraguar (mixed), Infernodevil (mixed), Hamageddon (phys)<br>Miasmanewt (spec), Mirekomodo (phys), Infernodevil (mixed), Cockadoodoom (phys)<br>Hisstrionic (spec), Miasmanewt (spec), Maelshark (phys), Hamageddon (phys) |
| 22 | Venom + Spiker | 51.5% (52, 52, 51) | +3% | Miasmanewt (spec), Cobraguar (mixed), Cactastrophe (mixed), Iguanope (phys)<br>Miasmanewt (spec), Bufoon (spec), Cactastrophe (mixed), Crownstar (mixed)<br>Miasmanewt (spec), Bufoon (spec), Cactastrophe (mixed), Sunthorn (phys) |
| 23 | Berserker + Saboteur | 51.2% (54, 59, 41) | +2% | Hamageddon (phys), Infernodevil (mixed), Winterwidow (phys), Eclipsehyena (mixed)<br>Infernodevil (mixed), Glaciersaber (phys), Winterwidow (phys), Catastrophe (mixed)<br>Ashmandrill (phys), Tantrumpet (phys), Redtapeworm (spec), Motheaten (spec) |
| 24 | Slugger + Bulwark | 51.2% (65, 50, 38) | +2% | Seismobison (phys), Hippowham (phys), Ferroboar (phys), Scarabulk (phys)<br>Hippowham (phys), Unbearable (phys), Basalthorn (phys), Boulderdash (phys)<br>Clobster (phys), Batteram (phys), Bergwalrus (phys), Escargoliath (mixed) |
| 25 | Spiker + Saboteur | 50.4% (56, 49, 47) | +1% | Pangopine (phys), Crownstar (mixed), Scapegoat (phys), Motheaten (spec)<br>Pangopine (phys), Briarhart (phys), Redtapeworm (spec), Winterwidow (phys)<br>Pangopine (phys), Briarhart (phys), Coodetat (phys), Scapegoat (phys) |
| 26 | Flurry + Trickster | 50.2% (38, 56, 57) | +0% | Squirrage (phys), Galemantis (phys), Glintfisher (mixed), Polecatapult (phys)<br>Gnawty (phys), Sandspinner (phys), Miragejackal (mixed), Glintfisher (mixed)<br>Gnawty (phys), Sandspinner (phys), Acrobat (phys), Kleptocoon (phys) |
| 27 | Mystic + Trickster | 49.4% (43, 52, 52) | -1% | Chandelich (spec), Borealmanta (mixed), Corvillain (spec), Mocktopus (spec)<br>Borealmanta (mixed), Nebulafox (spec), Corvillain (spec), Polecatapult (phys)<br>Axolunar (spec), Nebulafox (spec), Shameleon (mixed), Wispferret (spec) |
| 28 | Venom + Saboteur | 49.2% (46, 51, 50) | -2% | Bufoon (spec), Hisstrionic (spec), Abyssangler (spec), Eclipsehyena (mixed)<br>Cobraguar (mixed), Bufoon (spec), Redtapeworm (spec), Winterwidow (phys)<br>Slimeball (spec), Cobraguar (mixed), Eclipsehyena (mixed), Redtapeworm (spec) |
| 29 | Flurry + Venom | 46.3% (48, 38, 53) | -7% | Gnawty (phys), Sandspinner (phys), Miasmanewt (spec), Cobraguar (mixed)<br>Pecktacular (phys), Sandspinner (phys), Vitriopede (phys), Cobraguar (mixed)<br>Pecktacular (phys), Ottermatic (phys), Mirekomodo (phys), Stankenstein (mixed) |
| 30 | Slugger + Venom | 45.9% (48, 38, 51) | -8% | Batteram (phys), Haymoose (phys), Mirekomodo (phys), Cobraguar (mixed)<br>Batteram (phys), Unbearable (phys), Mirekomodo (phys), Scourgefin (spec)<br>Seismobison (phys), Thunderyak (phys), Cobraguar (mixed), Bufoon (spec) |
| 31 | Flurry + Nurturer | 44.3% (48, 33, 52) | -11% | Ottermatic (phys), Gnawty (phys), Grovebear (phys), Endeerment (mixed)<br>Tempestrel (spec), Tarantapper (phys), Wellmanatee (mixed), Capybarista (mixed)<br>Ottermatic (phys), Gnawty (phys), Motherclucker (phys), Endeerment (mixed) |
| 32 | Spiker + Berserker | 44.0% (52, 31, 49) | -12% | Cactastrophe (mixed), Briarhart (phys), Hamageddon (phys), Glaciersaber (phys)<br>Pangopine (phys), Cactastrophe (mixed), Cockadoodoom (phys), Chihuahorror (phys)<br>Cactastrophe (mixed), Pangopine (phys), Hamageddon (phys), Glaciersaber (phys) |
| 33 | Flurry + Spiker | 43.7% (43, 48, 40) | -13% | Tempestrel (spec), Gnawty (phys), Sunthorn (phys), Quillotine (phys)<br>Sandspinner (phys), Ottermatic (phys), Sunthorn (phys), Quillotine (phys)<br>Piranhavoc (phys), Sandspinner (phys), Quillotine (phys), Crownstar (mixed) |
| 34 | Mystic + Berserker | 43.6% (43, 46, 42) | -13% | Axolunar (spec), Nebulafox (spec), Gandemonium (mixed), Cockadoodoom (phys)<br>Chandelich (spec), Axolunar (spec), Infernodevil (mixed), Gandemonium (mixed)<br>Axolunar (spec), Mothematics (spec), Infernodevil (mixed), Gandemonium (mixed) |
| 35 | Slugger + Spiker | 43.5% (44, 48, 39) | -13% | Clobster (phys), Batteram (phys), Quillotine (phys), Pangopine (phys)<br>Batteram (phys), Seismobison (phys), Pangopine (phys), Quillotine (phys)<br>Magmagator (phys), Unbearable (phys), Crownstar (mixed), Cactastrophe (mixed) |
| 36 | Bulwark + Mystic | 41.3% (33, 50, 41) | -17% | Basalthorn (phys), Kettleback (spec), Borealmanta (mixed), Axolunar (spec)<br>Cragodon (phys), Kettleback (spec), Mothematics (spec), Nebulafox (spec)<br>Boulderdash (phys), Kettleback (spec), Chandelich (spec), Axolunar (spec) |
| 37 | Bulwark + Nurturer | 40.9% (49, 41, 33) | -18% | Scarabulk (phys), Bergwalrus (phys), Endeerment (mixed), Motherclucker (phys)<br>Boulderdash (phys), Basalthorn (phys), Wellmanatee (mixed), Grovebear (phys)<br>Basalthorn (phys), Boulderdash (phys), Endeerment (mixed), Wellmanatee (mixed) |
| 38 | Flurry + Mystic | 40.8% (41, 53, 29) | -18% | Tempestrel (spec), Buzzkill (phys), Axolunar (spec), Borealmanta (mixed)<br>Tempestrel (spec), Sandspinner (phys), Axolunar (spec), Borealmanta (mixed)<br>Tempestrel (spec), Gnawty (phys), Cosmole (spec), Borealmanta (mixed) |
| 39 | Bulwark + Berserker | 40.1% (40, 32, 48) | -20% | Cragodon (phys), Basalthorn (phys), Tantrumpet (phys), Cockadoodoom (phys)<br>Bergwalrus (phys), Boulderdash (phys), Glaciersaber (phys), Gandemonium (mixed)<br>Cragodon (phys), Basalthorn (phys), Glaciersaber (phys), Infernodevil (mixed) |
| 40 | Mystic + Spiker | 39.5% (41, 33, 44) | -21% | Borealmanta (mixed), Reveriekoi (spec), Cactastrophe (mixed), Crownstar (mixed)<br>Chandelich (spec), Axolunar (spec), Cactastrophe (mixed), Pangopine (phys)<br>Nebulafox (spec), Borealmanta (mixed), Cactastrophe (mixed), Pangopine (phys) |
| 41 | Nurturer + Berserker | 39.4% (35, 39, 44) | -21% | Endeerment (mixed), Grovebear (phys), Glaciersaber (phys), Infernodevil (mixed)<br>Wellmanatee (mixed), Motherclucker (phys), Infernodevil (mixed), Glaciersaber (phys)<br>Motherclucker (phys), Grovebear (phys), Infernodevil (mixed), Maelshark (phys) |
| 42 | Slugger + Trickster | 37.7% (42, 39, 32) | -25% | Hippowham (phys), Unbearable (phys), Corvillain (spec), Miragejackal (mixed)<br>Meteorhawk (phys), Magmagator (phys), Acrobat (phys), Glintfisher (mixed)<br>Hippowham (phys), Thunderyak (phys), Polecatapult (phys), Miragejackal (mixed) |
| 43 | Berserker + Trickster | 35.7% (24, 48, 35) | -29% | Tantrumpet (phys), Cockadoodoom (phys), Polecatapult (phys), Mocktopus (spec)<br>Cockadoodoom (phys), Infernodevil (mixed), Miragejackal (mixed), Glintfisher (mixed)<br>Ashmandrill (phys), Glaciersaber (phys), Acrobat (phys), Polecatapult (phys) |
| 44 | Slugger + Mystic | 32.8% (27, 31, 41) | -34% | Clobster (phys), Unbearable (phys), Borealmanta (mixed), Owlchemist (spec)<br>Batteram (phys), Magmagator (phys), Kitsunova (spec), Axolunar (spec)<br>Batteram (phys), Unbearable (phys), Medusage (spec), Nebulafox (spec) |
| 45 | Nurturer + Trickster | 30.3% (26, 36, 29) | -39% | Wellmanatee (mixed), Solaceswan (spec), Kleptocoon (phys), Acrobat (phys)<br>Wellmanatee (mixed), Motherclucker (phys), Corvillain (spec), Acrobat (phys)<br>Wellmanatee (mixed), Casserowl (spec), Corvillain (spec), Mirrorcuttle (spec) |

## Every playstyle on its own

### Flurry

As four: 52.2% (+4%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Berserker | 63.6% (67, 60, 64) | +27% | Sandspinner (phys), Buzzkill (phys), Cockadoodoom (phys), Glaciersaber (phys)<br>Sandspinner (phys), Squirrage (phys), Wolverrage (phys), Glaciersaber (phys)<br>Piranhavoc (phys), Sandspinner (phys), Tantrumpet (phys), Ashmandrill (phys) |
| Slugger | 56.0% (57, 56, 55) | +12% | Piranhavoc (phys), Tempestrel (spec), Hippowham (phys), Batteram (phys)<br>Gnawty (phys), Ottermatic (phys), Unbearable (phys), Seismobison (phys)<br>Gnawty (phys), Piranhavoc (phys), Clobster (phys), Mantislam (phys) |
| Bulwark | 54.7% (50, 63, 51) | +9% | Gnawty (phys), Tarantapper (phys), Boulderdash (phys), Ferroboar (phys)<br>Gnawty (phys), Sandspinner (phys), Boulderdash (phys), Cragodon (phys)<br>Pecktacular (phys), Squirrage (phys), Bergwalrus (phys), Boulderdash (phys) |
| Saboteur | 54.0% (59, 46, 56) | +8% | Pecktacular (phys), Sandspinner (phys), Eclipsehyena (mixed), Scapegoat (phys)<br>Squirrage (phys), Tempestrel (spec), Bureaucrat (mixed), Scapegoat (phys)<br>Gnawty (phys), Squirrage (phys), Scapegoat (phys), Droughtwing (phys) |
| Trickster | 50.2% (38, 56, 57) | +0% | Squirrage (phys), Galemantis (phys), Glintfisher (mixed), Polecatapult (phys)<br>Gnawty (phys), Sandspinner (phys), Miragejackal (mixed), Glintfisher (mixed)<br>Gnawty (phys), Sandspinner (phys), Acrobat (phys), Kleptocoon (phys) |
| Venom | 46.3% (48, 38, 53) | -7% | Gnawty (phys), Sandspinner (phys), Miasmanewt (spec), Cobraguar (mixed)<br>Pecktacular (phys), Sandspinner (phys), Vitriopede (phys), Cobraguar (mixed)<br>Pecktacular (phys), Ottermatic (phys), Mirekomodo (phys), Stankenstein (mixed) |
| Nurturer | 44.3% (48, 33, 52) | -11% | Ottermatic (phys), Gnawty (phys), Grovebear (phys), Endeerment (mixed)<br>Tempestrel (spec), Tarantapper (phys), Wellmanatee (mixed), Capybarista (mixed)<br>Ottermatic (phys), Gnawty (phys), Motherclucker (phys), Endeerment (mixed) |
| Spiker | 43.7% (43, 48, 40) | -13% | Tempestrel (spec), Gnawty (phys), Sunthorn (phys), Quillotine (phys)<br>Sandspinner (phys), Ottermatic (phys), Sunthorn (phys), Quillotine (phys)<br>Piranhavoc (phys), Sandspinner (phys), Quillotine (phys), Crownstar (mixed) |
| Mystic | 40.8% (41, 53, 29) | -18% | Tempestrel (spec), Buzzkill (phys), Axolunar (spec), Borealmanta (mixed)<br>Tempestrel (spec), Sandspinner (phys), Axolunar (spec), Borealmanta (mixed)<br>Tempestrel (spec), Gnawty (phys), Cosmole (spec), Borealmanta (mixed) |

### Slugger

As four: 51.6% (+3%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Saboteur | 60.7% (67, 52, 63) | +21% | Hippowham (phys), Seismobison (phys), Droughtwing (phys), Winterwidow (phys)<br>Seismobison (phys), Unbearable (phys), Weevildoer (phys), Coodetat (phys)<br>Batteram (phys), Seismobison (phys), Weevildoer (phys), Scapegoat (phys) |
| Berserker | 56.5% (54, 54, 62) | +13% | Hippowham (phys), Mantislam (phys), Hamageddon (phys), Infernodevil (mixed)<br>Seismobison (phys), Haymoose (phys), Ashmandrill (phys), Infernodevil (mixed)<br>Batteram (phys), Hippowham (phys), Infernodevil (mixed), Tantrumpet (phys) |
| Flurry | 56.0% (57, 56, 55) | +12% | Piranhavoc (phys), Tempestrel (spec), Hippowham (phys), Batteram (phys)<br>Gnawty (phys), Ottermatic (phys), Unbearable (phys), Seismobison (phys)<br>Gnawty (phys), Piranhavoc (phys), Clobster (phys), Mantislam (phys) |
| Nurturer | 53.9% (49, 57, 55) | +8% | Unbearable (phys), Batteram (phys), Grovebear (phys), Capybarista (mixed)<br>Magmagator (phys), Unbearable (phys), Motherclucker (phys), Endeerment (mixed)<br>Unbearable (phys), Meteorhawk (phys), Motherclucker (phys), Capybarista (mixed) |
| Bulwark | 51.2% (65, 50, 38) | +2% | Seismobison (phys), Hippowham (phys), Ferroboar (phys), Scarabulk (phys)<br>Hippowham (phys), Unbearable (phys), Basalthorn (phys), Boulderdash (phys)<br>Clobster (phys), Batteram (phys), Bergwalrus (phys), Escargoliath (mixed) |
| Venom | 45.9% (48, 38, 51) | -8% | Batteram (phys), Haymoose (phys), Mirekomodo (phys), Cobraguar (mixed)<br>Batteram (phys), Unbearable (phys), Mirekomodo (phys), Scourgefin (spec)<br>Seismobison (phys), Thunderyak (phys), Cobraguar (mixed), Bufoon (spec) |
| Spiker | 43.5% (44, 48, 39) | -13% | Clobster (phys), Batteram (phys), Quillotine (phys), Pangopine (phys)<br>Batteram (phys), Seismobison (phys), Pangopine (phys), Quillotine (phys)<br>Magmagator (phys), Unbearable (phys), Crownstar (mixed), Cactastrophe (mixed) |
| Trickster | 37.7% (42, 39, 32) | -25% | Hippowham (phys), Unbearable (phys), Corvillain (spec), Miragejackal (mixed)<br>Meteorhawk (phys), Magmagator (phys), Acrobat (phys), Glintfisher (mixed)<br>Hippowham (phys), Thunderyak (phys), Polecatapult (phys), Miragejackal (mixed) |
| Mystic | 32.8% (27, 31, 41) | -34% | Clobster (phys), Unbearable (phys), Borealmanta (mixed), Owlchemist (spec)<br>Batteram (phys), Magmagator (phys), Kitsunova (spec), Axolunar (spec)<br>Batteram (phys), Unbearable (phys), Medusage (spec), Nebulafox (spec) |

### Bulwark

As four: 53.4% (+7%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Venom | 64.3% (65, 64, 63) | +29% | Bergwalrus (phys), Purrloaf (mixed), Cobraguar (mixed), Mirekomodo (phys)<br>Cragodon (phys), Armadillord (phys), Cobraguar (mixed), Bufoon (spec)<br>Basalthorn (phys), Boulderdash (phys), Miasmanewt (spec), Cobraguar (mixed) |
| Spiker | 60.0% (52, 68, 60) | +20% | Boulderdash (phys), Ferroboar (phys), Sunthorn (phys), Iguanope (phys)<br>Cragodon (phys), Scarabulk (phys), Pangopine (phys), Cactastrophe (mixed)<br>Boulderdash (phys), Basalthorn (phys), Cactastrophe (mixed), Briarhart (phys) |
| Saboteur | 56.1% (49, 60, 59) | +12% | Basalthorn (phys), Cragodon (phys), Winterwidow (phys), Droughtwing (phys)<br>Cragodon (phys), Basalthorn (phys), Dirgeraven (spec), Winterwidow (phys)<br>Cragodon (phys), Basalthorn (phys), Winterwidow (phys), Dirgeraven (spec) |
| Flurry | 54.7% (50, 63, 51) | +9% | Gnawty (phys), Tarantapper (phys), Boulderdash (phys), Ferroboar (phys)<br>Gnawty (phys), Sandspinner (phys), Boulderdash (phys), Cragodon (phys)<br>Pecktacular (phys), Squirrage (phys), Bergwalrus (phys), Boulderdash (phys) |
| Trickster | 52.5% (52, 54, 51) | +5% | Cragodon (phys), Bergwalrus (phys), Polecatapult (phys), Kleptocoon (phys)<br>Cragodon (phys), Armadillord (phys), Wispferret (spec), Polecatapult (phys)<br>Cragodon (phys), Boulderdash (phys), Shameleon (mixed), Kleptocoon (phys) |
| Slugger | 51.2% (65, 50, 38) | +2% | Seismobison (phys), Hippowham (phys), Ferroboar (phys), Scarabulk (phys)<br>Hippowham (phys), Unbearable (phys), Basalthorn (phys), Boulderdash (phys)<br>Clobster (phys), Batteram (phys), Bergwalrus (phys), Escargoliath (mixed) |
| Mystic | 41.3% (33, 50, 41) | -17% | Basalthorn (phys), Kettleback (spec), Borealmanta (mixed), Axolunar (spec)<br>Cragodon (phys), Kettleback (spec), Mothematics (spec), Nebulafox (spec)<br>Boulderdash (phys), Kettleback (spec), Chandelich (spec), Axolunar (spec) |
| Nurturer | 40.9% (49, 41, 33) | -18% | Scarabulk (phys), Bergwalrus (phys), Endeerment (mixed), Motherclucker (phys)<br>Boulderdash (phys), Basalthorn (phys), Wellmanatee (mixed), Grovebear (phys)<br>Basalthorn (phys), Boulderdash (phys), Endeerment (mixed), Wellmanatee (mixed) |
| Berserker | 40.1% (40, 32, 48) | -20% | Cragodon (phys), Basalthorn (phys), Tantrumpet (phys), Cockadoodoom (phys)<br>Bergwalrus (phys), Boulderdash (phys), Glaciersaber (phys), Gandemonium (mixed)<br>Cragodon (phys), Basalthorn (phys), Glaciersaber (phys), Infernodevil (mixed) |

### Mystic

As four: 51.4% (+3%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Nurturer | 63.9% (62, 61, 68) | +28% | Axolunar (spec), Borealmanta (mixed), Solaceswan (spec), Capybarista (mixed)<br>Chandelich (spec), Borealmanta (mixed), Hearthdove (spec), Capybarista (mixed)<br>Axolunar (spec), Borealmanta (mixed), Solaceswan (spec), Hearthdove (spec) |
| Saboteur | 61.9% (64, 59, 63) | +24% | Owlchemist (spec), Nebulafox (spec), Bureaucrat (mixed), Motheaten (spec)<br>Borealmanta (mixed), Axolunar (spec), Winterwidow (phys), Abyssangler (spec)<br>Borealmanta (mixed), Chandelich (spec), Dirgeraven (spec), Abyssangler (spec) |
| Venom | 58.3% (51, 63, 61) | +17% | Axolunar (spec), Reveriekoi (spec), Miasmanewt (spec), Bufoon (spec)<br>Borealmanta (mixed), Chandelich (spec), Miasmanewt (spec), Cobraguar (mixed)<br>Borealmanta (mixed), Axolunar (spec), Mirekomodo (phys), Cobraguar (mixed) |
| Trickster | 49.4% (43, 52, 52) | -1% | Chandelich (spec), Borealmanta (mixed), Corvillain (spec), Mocktopus (spec)<br>Borealmanta (mixed), Nebulafox (spec), Corvillain (spec), Polecatapult (phys)<br>Axolunar (spec), Nebulafox (spec), Shameleon (mixed), Wispferret (spec) |
| Berserker | 43.6% (43, 46, 42) | -13% | Axolunar (spec), Nebulafox (spec), Gandemonium (mixed), Cockadoodoom (phys)<br>Chandelich (spec), Axolunar (spec), Infernodevil (mixed), Gandemonium (mixed)<br>Axolunar (spec), Mothematics (spec), Infernodevil (mixed), Gandemonium (mixed) |
| Bulwark | 41.3% (33, 50, 41) | -17% | Basalthorn (phys), Kettleback (spec), Borealmanta (mixed), Axolunar (spec)<br>Cragodon (phys), Kettleback (spec), Mothematics (spec), Nebulafox (spec)<br>Boulderdash (phys), Kettleback (spec), Chandelich (spec), Axolunar (spec) |
| Flurry | 40.8% (41, 53, 29) | -18% | Tempestrel (spec), Buzzkill (phys), Axolunar (spec), Borealmanta (mixed)<br>Tempestrel (spec), Sandspinner (phys), Axolunar (spec), Borealmanta (mixed)<br>Tempestrel (spec), Gnawty (phys), Cosmole (spec), Borealmanta (mixed) |
| Spiker | 39.5% (41, 33, 44) | -21% | Borealmanta (mixed), Reveriekoi (spec), Cactastrophe (mixed), Crownstar (mixed)<br>Chandelich (spec), Axolunar (spec), Cactastrophe (mixed), Pangopine (phys)<br>Nebulafox (spec), Borealmanta (mixed), Cactastrophe (mixed), Pangopine (phys) |
| Slugger | 32.8% (27, 31, 41) | -34% | Clobster (phys), Unbearable (phys), Borealmanta (mixed), Owlchemist (spec)<br>Batteram (phys), Magmagator (phys), Kitsunova (spec), Axolunar (spec)<br>Batteram (phys), Unbearable (phys), Medusage (spec), Nebulafox (spec) |

### Venom

As four: 50.5% (+1%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Bulwark | 64.3% (65, 64, 63) | +29% | Bergwalrus (phys), Purrloaf (mixed), Cobraguar (mixed), Mirekomodo (phys)<br>Cragodon (phys), Armadillord (phys), Cobraguar (mixed), Bufoon (spec)<br>Basalthorn (phys), Boulderdash (phys), Miasmanewt (spec), Cobraguar (mixed) |
| Mystic | 58.3% (51, 63, 61) | +17% | Axolunar (spec), Reveriekoi (spec), Miasmanewt (spec), Bufoon (spec)<br>Borealmanta (mixed), Chandelich (spec), Miasmanewt (spec), Cobraguar (mixed)<br>Borealmanta (mixed), Axolunar (spec), Mirekomodo (phys), Cobraguar (mixed) |
| Nurturer | 53.3% (48, 49, 63) | +7% | Bufoon (spec), Mirekomodo (phys), Casserowl (spec), Endeerment (mixed)<br>Slimeball (spec), Mirekomodo (phys), Solaceswan (spec), Wellmanatee (mixed)<br>Mirekomodo (phys), Miasmanewt (spec), Wellmanatee (mixed), Capybarista (mixed) |
| Trickster | 52.6% (60, 51, 47) | +5% | Mirekomodo (phys), Cobraguar (mixed), Mocktopus (spec), Wispferret (spec)<br>Bufoon (spec), Mirekomodo (phys), Umbralynx (mixed), Corvillain (spec)<br>Miasmanewt (spec), Bufoon (spec), Mocktopus (spec), Shameleon (mixed) |
| Berserker | 52.1% (62, 50, 45) | +4% | Bufoon (spec), Cobraguar (mixed), Infernodevil (mixed), Hamageddon (phys)<br>Miasmanewt (spec), Mirekomodo (phys), Infernodevil (mixed), Cockadoodoom (phys)<br>Hisstrionic (spec), Miasmanewt (spec), Maelshark (phys), Hamageddon (phys) |
| Spiker | 51.5% (52, 52, 51) | +3% | Miasmanewt (spec), Cobraguar (mixed), Cactastrophe (mixed), Iguanope (phys)<br>Miasmanewt (spec), Bufoon (spec), Cactastrophe (mixed), Crownstar (mixed)<br>Miasmanewt (spec), Bufoon (spec), Cactastrophe (mixed), Sunthorn (phys) |
| Saboteur | 49.2% (46, 51, 50) | -2% | Bufoon (spec), Hisstrionic (spec), Abyssangler (spec), Eclipsehyena (mixed)<br>Cobraguar (mixed), Bufoon (spec), Redtapeworm (spec), Winterwidow (phys)<br>Slimeball (spec), Cobraguar (mixed), Eclipsehyena (mixed), Redtapeworm (spec) |
| Flurry | 46.3% (48, 38, 53) | -7% | Gnawty (phys), Sandspinner (phys), Miasmanewt (spec), Cobraguar (mixed)<br>Pecktacular (phys), Sandspinner (phys), Vitriopede (phys), Cobraguar (mixed)<br>Pecktacular (phys), Ottermatic (phys), Mirekomodo (phys), Stankenstein (mixed) |
| Slugger | 45.9% (48, 38, 51) | -8% | Batteram (phys), Haymoose (phys), Mirekomodo (phys), Cobraguar (mixed)<br>Batteram (phys), Unbearable (phys), Mirekomodo (phys), Scourgefin (spec)<br>Seismobison (phys), Thunderyak (phys), Cobraguar (mixed), Bufoon (spec) |

### Spiker

As four: 52.7% (+5%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Bulwark | 60.0% (52, 68, 60) | +20% | Boulderdash (phys), Ferroboar (phys), Sunthorn (phys), Iguanope (phys)<br>Cragodon (phys), Scarabulk (phys), Pangopine (phys), Cactastrophe (mixed)<br>Boulderdash (phys), Basalthorn (phys), Cactastrophe (mixed), Briarhart (phys) |
| Trickster | 59.0% (61, 57, 58) | +18% | Cactastrophe (mixed), Pangopine (phys), Kleptocoon (phys), Mirrorcuttle (spec)<br>Pangopine (phys), Crownstar (mixed), Kleptocoon (phys), Mirrorcuttle (spec)<br>Crownstar (mixed), Quillotine (phys), Corvillain (spec), Umbralynx (mixed) |
| Nurturer | 53.6% (59, 58, 43) | +7% | Crownstar (mixed), Iguanope (phys), Capybarista (mixed), Wellmanatee (mixed)<br>Pangopine (phys), Crownstar (mixed), Solaceswan (spec), Wellmanatee (mixed)<br>Quillotine (phys), Iguanope (phys), Wellmanatee (mixed), Grovebear (phys) |
| Venom | 51.5% (52, 52, 51) | +3% | Miasmanewt (spec), Cobraguar (mixed), Cactastrophe (mixed), Iguanope (phys)<br>Miasmanewt (spec), Bufoon (spec), Cactastrophe (mixed), Crownstar (mixed)<br>Miasmanewt (spec), Bufoon (spec), Cactastrophe (mixed), Sunthorn (phys) |
| Saboteur | 50.4% (56, 49, 47) | +1% | Pangopine (phys), Crownstar (mixed), Scapegoat (phys), Motheaten (spec)<br>Pangopine (phys), Briarhart (phys), Redtapeworm (spec), Winterwidow (phys)<br>Pangopine (phys), Briarhart (phys), Coodetat (phys), Scapegoat (phys) |
| Berserker | 44.0% (52, 31, 49) | -12% | Cactastrophe (mixed), Briarhart (phys), Hamageddon (phys), Glaciersaber (phys)<br>Pangopine (phys), Cactastrophe (mixed), Cockadoodoom (phys), Chihuahorror (phys)<br>Cactastrophe (mixed), Pangopine (phys), Hamageddon (phys), Glaciersaber (phys) |
| Flurry | 43.7% (43, 48, 40) | -13% | Tempestrel (spec), Gnawty (phys), Sunthorn (phys), Quillotine (phys)<br>Sandspinner (phys), Ottermatic (phys), Sunthorn (phys), Quillotine (phys)<br>Piranhavoc (phys), Sandspinner (phys), Quillotine (phys), Crownstar (mixed) |
| Slugger | 43.5% (44, 48, 39) | -13% | Clobster (phys), Batteram (phys), Quillotine (phys), Pangopine (phys)<br>Batteram (phys), Seismobison (phys), Pangopine (phys), Quillotine (phys)<br>Magmagator (phys), Unbearable (phys), Crownstar (mixed), Cactastrophe (mixed) |
| Mystic | 39.5% (41, 33, 44) | -21% | Borealmanta (mixed), Reveriekoi (spec), Cactastrophe (mixed), Crownstar (mixed)<br>Chandelich (spec), Axolunar (spec), Cactastrophe (mixed), Pangopine (phys)<br>Nebulafox (spec), Borealmanta (mixed), Cactastrophe (mixed), Pangopine (phys) |

### Nurturer

As four: 51.1% (+2%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Mystic | 63.9% (62, 61, 68) | +28% | Axolunar (spec), Borealmanta (mixed), Solaceswan (spec), Capybarista (mixed)<br>Chandelich (spec), Borealmanta (mixed), Hearthdove (spec), Capybarista (mixed)<br>Axolunar (spec), Borealmanta (mixed), Solaceswan (spec), Hearthdove (spec) |
| Saboteur | 60.3% (65, 57, 59) | +21% | Wellmanatee (mixed), Capybarista (mixed), Winterwidow (phys), Motheaten (spec)<br>Endeerment (mixed), Capybarista (mixed), Motheaten (spec), Eclipsehyena (mixed)<br>Wellmanatee (mixed), Endeerment (mixed), Redtapeworm (spec), Abyssangler (spec) |
| Slugger | 53.9% (49, 57, 55) | +8% | Unbearable (phys), Batteram (phys), Grovebear (phys), Capybarista (mixed)<br>Magmagator (phys), Unbearable (phys), Motherclucker (phys), Endeerment (mixed)<br>Unbearable (phys), Meteorhawk (phys), Motherclucker (phys), Capybarista (mixed) |
| Spiker | 53.6% (59, 58, 43) | +7% | Crownstar (mixed), Iguanope (phys), Capybarista (mixed), Wellmanatee (mixed)<br>Pangopine (phys), Crownstar (mixed), Solaceswan (spec), Wellmanatee (mixed)<br>Quillotine (phys), Iguanope (phys), Wellmanatee (mixed), Grovebear (phys) |
| Venom | 53.3% (48, 49, 63) | +7% | Bufoon (spec), Mirekomodo (phys), Casserowl (spec), Endeerment (mixed)<br>Slimeball (spec), Mirekomodo (phys), Solaceswan (spec), Wellmanatee (mixed)<br>Mirekomodo (phys), Miasmanewt (spec), Wellmanatee (mixed), Capybarista (mixed) |
| Flurry | 44.3% (48, 33, 52) | -11% | Ottermatic (phys), Gnawty (phys), Grovebear (phys), Endeerment (mixed)<br>Tempestrel (spec), Tarantapper (phys), Wellmanatee (mixed), Capybarista (mixed)<br>Ottermatic (phys), Gnawty (phys), Motherclucker (phys), Endeerment (mixed) |
| Bulwark | 40.9% (49, 41, 33) | -18% | Scarabulk (phys), Bergwalrus (phys), Endeerment (mixed), Motherclucker (phys)<br>Boulderdash (phys), Basalthorn (phys), Wellmanatee (mixed), Grovebear (phys)<br>Basalthorn (phys), Boulderdash (phys), Endeerment (mixed), Wellmanatee (mixed) |
| Berserker | 39.4% (35, 39, 44) | -21% | Endeerment (mixed), Grovebear (phys), Glaciersaber (phys), Infernodevil (mixed)<br>Wellmanatee (mixed), Motherclucker (phys), Infernodevil (mixed), Glaciersaber (phys)<br>Motherclucker (phys), Grovebear (phys), Infernodevil (mixed), Maelshark (phys) |
| Trickster | 30.3% (26, 36, 29) | -39% | Wellmanatee (mixed), Solaceswan (spec), Kleptocoon (phys), Acrobat (phys)<br>Wellmanatee (mixed), Motherclucker (phys), Corvillain (spec), Acrobat (phys)<br>Wellmanatee (mixed), Casserowl (spec), Corvillain (spec), Mirrorcuttle (spec) |

### Berserker

As four: 46.2% (-8%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Flurry | 63.6% (67, 60, 64) | +27% | Sandspinner (phys), Buzzkill (phys), Cockadoodoom (phys), Glaciersaber (phys)<br>Sandspinner (phys), Squirrage (phys), Wolverrage (phys), Glaciersaber (phys)<br>Piranhavoc (phys), Sandspinner (phys), Tantrumpet (phys), Ashmandrill (phys) |
| Slugger | 56.5% (54, 54, 62) | +13% | Hippowham (phys), Mantislam (phys), Hamageddon (phys), Infernodevil (mixed)<br>Seismobison (phys), Haymoose (phys), Ashmandrill (phys), Infernodevil (mixed)<br>Batteram (phys), Hippowham (phys), Infernodevil (mixed), Tantrumpet (phys) |
| Venom | 52.1% (62, 50, 45) | +4% | Bufoon (spec), Cobraguar (mixed), Infernodevil (mixed), Hamageddon (phys)<br>Miasmanewt (spec), Mirekomodo (phys), Infernodevil (mixed), Cockadoodoom (phys)<br>Hisstrionic (spec), Miasmanewt (spec), Maelshark (phys), Hamageddon (phys) |
| Saboteur | 51.2% (54, 59, 41) | +2% | Hamageddon (phys), Infernodevil (mixed), Winterwidow (phys), Eclipsehyena (mixed)<br>Infernodevil (mixed), Glaciersaber (phys), Winterwidow (phys), Catastrophe (mixed)<br>Ashmandrill (phys), Tantrumpet (phys), Redtapeworm (spec), Motheaten (spec) |
| Spiker | 44.0% (52, 31, 49) | -12% | Cactastrophe (mixed), Briarhart (phys), Hamageddon (phys), Glaciersaber (phys)<br>Pangopine (phys), Cactastrophe (mixed), Cockadoodoom (phys), Chihuahorror (phys)<br>Cactastrophe (mixed), Pangopine (phys), Hamageddon (phys), Glaciersaber (phys) |
| Mystic | 43.6% (43, 46, 42) | -13% | Axolunar (spec), Nebulafox (spec), Gandemonium (mixed), Cockadoodoom (phys)<br>Chandelich (spec), Axolunar (spec), Infernodevil (mixed), Gandemonium (mixed)<br>Axolunar (spec), Mothematics (spec), Infernodevil (mixed), Gandemonium (mixed) |
| Bulwark | 40.1% (40, 32, 48) | -20% | Cragodon (phys), Basalthorn (phys), Tantrumpet (phys), Cockadoodoom (phys)<br>Bergwalrus (phys), Boulderdash (phys), Glaciersaber (phys), Gandemonium (mixed)<br>Cragodon (phys), Basalthorn (phys), Glaciersaber (phys), Infernodevil (mixed) |
| Nurturer | 39.4% (35, 39, 44) | -21% | Endeerment (mixed), Grovebear (phys), Glaciersaber (phys), Infernodevil (mixed)<br>Wellmanatee (mixed), Motherclucker (phys), Infernodevil (mixed), Glaciersaber (phys)<br>Motherclucker (phys), Grovebear (phys), Infernodevil (mixed), Maelshark (phys) |
| Trickster | 35.7% (24, 48, 35) | -29% | Tantrumpet (phys), Cockadoodoom (phys), Polecatapult (phys), Mocktopus (spec)<br>Cockadoodoom (phys), Infernodevil (mixed), Miragejackal (mixed), Glintfisher (mixed)<br>Ashmandrill (phys), Glaciersaber (phys), Acrobat (phys), Polecatapult (phys) |

### Trickster

As four: 44.9% (-10%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Saboteur | 59.9% (59, 58, 62) | +20% | Kleptocoon (phys), Mirrorcuttle (spec), Motheaten (spec), Dirgeraven (spec)<br>Wispferret (spec), Umbralynx (mixed), Motheaten (spec), Redtapeworm (spec)<br>Miragejackal (mixed), Wispferret (spec), Redtapeworm (spec), Motheaten (spec) |
| Spiker | 59.0% (61, 57, 58) | +18% | Cactastrophe (mixed), Pangopine (phys), Kleptocoon (phys), Mirrorcuttle (spec)<br>Pangopine (phys), Crownstar (mixed), Kleptocoon (phys), Mirrorcuttle (spec)<br>Crownstar (mixed), Quillotine (phys), Corvillain (spec), Umbralynx (mixed) |
| Venom | 52.6% (60, 51, 47) | +5% | Mirekomodo (phys), Cobraguar (mixed), Mocktopus (spec), Wispferret (spec)<br>Bufoon (spec), Mirekomodo (phys), Umbralynx (mixed), Corvillain (spec)<br>Miasmanewt (spec), Bufoon (spec), Mocktopus (spec), Shameleon (mixed) |
| Bulwark | 52.5% (52, 54, 51) | +5% | Cragodon (phys), Bergwalrus (phys), Polecatapult (phys), Kleptocoon (phys)<br>Cragodon (phys), Armadillord (phys), Wispferret (spec), Polecatapult (phys)<br>Cragodon (phys), Boulderdash (phys), Shameleon (mixed), Kleptocoon (phys) |
| Flurry | 50.2% (38, 56, 57) | +0% | Squirrage (phys), Galemantis (phys), Glintfisher (mixed), Polecatapult (phys)<br>Gnawty (phys), Sandspinner (phys), Miragejackal (mixed), Glintfisher (mixed)<br>Gnawty (phys), Sandspinner (phys), Acrobat (phys), Kleptocoon (phys) |
| Mystic | 49.4% (43, 52, 52) | -1% | Chandelich (spec), Borealmanta (mixed), Corvillain (spec), Mocktopus (spec)<br>Borealmanta (mixed), Nebulafox (spec), Corvillain (spec), Polecatapult (phys)<br>Axolunar (spec), Nebulafox (spec), Shameleon (mixed), Wispferret (spec) |
| Slugger | 37.7% (42, 39, 32) | -25% | Hippowham (phys), Unbearable (phys), Corvillain (spec), Miragejackal (mixed)<br>Meteorhawk (phys), Magmagator (phys), Acrobat (phys), Glintfisher (mixed)<br>Hippowham (phys), Thunderyak (phys), Polecatapult (phys), Miragejackal (mixed) |
| Berserker | 35.7% (24, 48, 35) | -29% | Tantrumpet (phys), Cockadoodoom (phys), Polecatapult (phys), Mocktopus (spec)<br>Cockadoodoom (phys), Infernodevil (mixed), Miragejackal (mixed), Glintfisher (mixed)<br>Ashmandrill (phys), Glaciersaber (phys), Acrobat (phys), Polecatapult (phys) |
| Nurturer | 30.3% (26, 36, 29) | -39% | Wellmanatee (mixed), Solaceswan (spec), Kleptocoon (phys), Acrobat (phys)<br>Wellmanatee (mixed), Motherclucker (phys), Corvillain (spec), Acrobat (phys)<br>Wellmanatee (mixed), Casserowl (spec), Corvillain (spec), Mirrorcuttle (spec) |

### Saboteur

As four: 46.0% (-8%).

| Partner | Win rate | Relative to average | Nixies |
| :- | -: | -: | :- |
| Mystic | 61.9% (64, 59, 63) | +24% | Owlchemist (spec), Nebulafox (spec), Bureaucrat (mixed), Motheaten (spec)<br>Borealmanta (mixed), Axolunar (spec), Winterwidow (phys), Abyssangler (spec)<br>Borealmanta (mixed), Chandelich (spec), Dirgeraven (spec), Abyssangler (spec) |
| Slugger | 60.7% (67, 52, 63) | +21% | Hippowham (phys), Seismobison (phys), Droughtwing (phys), Winterwidow (phys)<br>Seismobison (phys), Unbearable (phys), Weevildoer (phys), Coodetat (phys)<br>Batteram (phys), Seismobison (phys), Weevildoer (phys), Scapegoat (phys) |
| Nurturer | 60.3% (65, 57, 59) | +21% | Wellmanatee (mixed), Capybarista (mixed), Winterwidow (phys), Motheaten (spec)<br>Endeerment (mixed), Capybarista (mixed), Motheaten (spec), Eclipsehyena (mixed)<br>Wellmanatee (mixed), Endeerment (mixed), Redtapeworm (spec), Abyssangler (spec) |
| Trickster | 59.9% (59, 58, 62) | +20% | Kleptocoon (phys), Mirrorcuttle (spec), Motheaten (spec), Dirgeraven (spec)<br>Wispferret (spec), Umbralynx (mixed), Motheaten (spec), Redtapeworm (spec)<br>Miragejackal (mixed), Wispferret (spec), Redtapeworm (spec), Motheaten (spec) |
| Bulwark | 56.1% (49, 60, 59) | +12% | Basalthorn (phys), Cragodon (phys), Winterwidow (phys), Droughtwing (phys)<br>Cragodon (phys), Basalthorn (phys), Dirgeraven (spec), Winterwidow (phys)<br>Cragodon (phys), Basalthorn (phys), Winterwidow (phys), Dirgeraven (spec) |
| Flurry | 54.0% (59, 46, 56) | +8% | Pecktacular (phys), Sandspinner (phys), Eclipsehyena (mixed), Scapegoat (phys)<br>Squirrage (phys), Tempestrel (spec), Bureaucrat (mixed), Scapegoat (phys)<br>Gnawty (phys), Squirrage (phys), Scapegoat (phys), Droughtwing (phys) |
| Berserker | 51.2% (54, 59, 41) | +2% | Hamageddon (phys), Infernodevil (mixed), Winterwidow (phys), Eclipsehyena (mixed)<br>Infernodevil (mixed), Glaciersaber (phys), Winterwidow (phys), Catastrophe (mixed)<br>Ashmandrill (phys), Tantrumpet (phys), Redtapeworm (spec), Motheaten (spec) |
| Spiker | 50.4% (56, 49, 47) | +1% | Pangopine (phys), Crownstar (mixed), Scapegoat (phys), Motheaten (spec)<br>Pangopine (phys), Briarhart (phys), Redtapeworm (spec), Winterwidow (phys)<br>Pangopine (phys), Briarhart (phys), Coodetat (phys), Scapegoat (phys) |
| Venom | 49.2% (46, 51, 50) | -2% | Bufoon (spec), Hisstrionic (spec), Abyssangler (spec), Eclipsehyena (mixed)<br>Cobraguar (mixed), Bufoon (spec), Redtapeworm (spec), Winterwidow (phys)<br>Slimeball (spec), Cobraguar (mixed), Eclipsehyena (mixed), Redtapeworm (spec) |

