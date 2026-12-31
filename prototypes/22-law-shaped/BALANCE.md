# Balance: which laws are good at which jobs

## Now, after the playtest work, 23 December 2026

Everything below this section was measured before that work, so its pay figures are out of date. Middle power, growth a minute, played by the script on the finished game:

| Job | Level 1 (3,000 runs) | Level 10 (700 runs) |
|---|---|---|
| Woodcutting, felling | 198 | 244 |
| Hauling felled logs | 271 | not run |
| Farming | 187 | 235 |
| Fishing | 203 | 255 |
| Mining | 212 | 273 |
| Hunting | 237 | 317 |
| The ridge | not run | 313 |

At level 1, 7 of the 3,000 runs earned nothing, all hauling and mostly Throw with Charge. Pull is the weakest law at hauling (0.71 of the middle) and best at mining (1.26). Loudness still leads at farming (1.30) and hunting (1.21). Tables by law, bend, shape, movement, reaction and skill are in `notes/laws.md` and `notes/bends.md`.

## Before the playtest work

From `node compare-jobs.js` (options: `--seconds=60 --within=200 --jobs=wood,haul`). A computer player did 6 jobs with 10 laws and 10 bends, 600 runs of 60 game seconds. Hauling is split from cutting. First-time bonuses are left out. No foes appear except in the hunt, and each job starts where its things are thickest.

**In short:** no law is useless, but the laws are too alike (mostly within 20% of the middle). Loudness is best at nearly everything. Weight and grip were not in the best three for growth at any job. Jobs pay very unequally.

## Growth a minute, compared with the middle law (* best three)

| Law | Cut | Haul | Farm | Fish | Mine | Hunt |
|---|---|---|---|---|---|---|
| Weight | 0.96 | 1.14 | 0.99 | 0.98 | 0.82 | 0.97 |
| Size | 1.08* | 1.28* | 0.95 | 0.84 | 1.00 | 1.01 |
| Speed | 0.95 | 1.16* | 0.97 | 0.84 | 0.78 | 0.80 |
| Pull | 1.12* | 0.80 | 1.05* | 0.74 | 1.01 | 0.75 |
| Bounce | 0.89 | 1.20* | 0.86 | 0.80 | 0.86 | 0.85 |
| Solidity | 1.07 | 0.95 | 1.01 | 1.04 | 1.10* | 1.15* |
| Grip | 0.97 | 1.05 | 0.92 | 1.02 | 1.00 | 1.05 |
| Height | 0.86 | 0.72 | 1.03 | 1.13* | 0.87 | 0.99 |
| Sharpness | 1.03 | 0.84 | 1.03* | 1.19* | 1.02* | 1.23* |
| Loudness | 1.19* | 0.85 | 1.14* | 1.23* | 1.24* | 1.42* |
| **Middle, growth a minute** | **277** | **58** | **53** | **112** | **289** | **154** |

By goods, weight is third at hauling and first at mining, and grip is second at mining. In a partial second run (half the bends), weight and grip did reach the best three at hauling. Treat gaps under about 15% as chance: there were only 10 runs behind each number.

Against the plan: size and speed do not stand out at farming (speed is second in food), pull is the worst at fishing, and height is the worst at cutting.

## Bends

Place is best or near it almost everywhere (1.9 times the middle at hauling), then Distance and Contrast. Bind (0.24 to 0.67) and Stride (0.24 to 0.69) looked weak, but both were tested with Ring and Kick. With Cone and Rush they rose, for example Bind hauling 32 to 99 and Stride farming 26 to 56, about level with Steal. So blame Ring with Kick, or how my player uses it, before the bends. The script now pairs them differently.

- **Stuck at zero:** 7 of 600 runs, all Ring with Kick.
- **Wildly better:** only hauling. Place, Halo and Dive earn about 3 times the middle with almost any law.

## Why the laws are so alike

Trees and crops are rooted, so pushes do nothing to them. Weight, grip and bounce mostly change how things move, so only the plain hit counts. Crops also have 1 health: any hit harvests them.

## Changes worth making

1. **Even out pay** (`GROW_PAYS` in `growth.js`): tree 4 to 2, boulder 5 to 2, ore 7 to 3, crop 2 to 4, log 6 to 12. By arithmetic, not a rerun, this puts every job near 105 to 155 a minute.
2. **Let shoves uproot trees** (`push` in `valley.js`): a standing tree takes `impulse * flung / mass * 0.04` damage. Tried on 3 bends, cutting only: grip went from fifth to second, bounce from joint last to third, and solidity from fourth to ninth. Weight only went from sixth to seventh. All cutting got faster, so lower tree pay or raise tree health with it.
3. **Give crops some health** (`cropRipens` in `things.js`): 1 to about 4, so laws matter on a farm. Not tried.
4. **Look into loudness before changing it.** Cutting `NOISE.harm` in `world.js` from 5 to 3.5 hardly mattered (cutting 453 to 471, mining 442 to 431, hunting 313 to 281), so that number is not the cause.

Also tried: letting floating things glide further. It helped six laws at hauling but not weight, so I would leave it.

## Limits

- The full run took 156 seconds on a busy machine, not under a minute. The script now defaults to 30 game seconds and stops starting runs after 55 real seconds, saying so if any are left.
- 140 of the 600 runs were cut short by a real-time limit and scored on what they had done.
- Reactions were not tested, and skills only in the separate run below. The player starts new, so its law is at 0.8 strength.

## Finished skill branches, 23 December 2026

Pay a minute at level 10 compared with no skills. 20 powers, 20 game seconds each, played by the script. Differences under about 0.1 mean little.

| Branch | Wood | Farm | Mine | Hunt |
|---|---|---|---|---|
| Broad and Echo only | 1.36 | 1.00 | 1.47 | 1.26 |
| Reach | 1.48 | 1.08 | 1.72 | 1.50 |
| Hold | 1.03 | 1.04 | 0.96 | 1.01 |
| Force | 1.28 | 1.11 | 1.23 | 1.10 |
| Self | 0.96 | 0.97 | 1.08 | 0.94 |
| Share | 1.23 | 1.01 | 1.26 | 0.94 |

Reach is the best earner, mostly from Broad and Echo. Hold and Self add nothing to pay here, but the script doesn't use them on purpose: it never saves a change for later or dashes to spread one.
