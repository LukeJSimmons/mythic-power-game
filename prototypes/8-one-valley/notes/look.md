# Look and sound

Files: `draw*.js` (not `draw-made.js`), `draw-check.html`, `sound.js`, `sound.test.js`.

## What changed

**1. Every law shows what it did, on things, foes and players.** Before, pull, bounce, grip and loudness showed nothing but the coloured ring and arrow. Each side now has its own flat sign, drawn from the law itself, so any power that uses the law gets it.

| Law | Low: before | Low: now | High: before | High: now |
|---|---|---|---|---|
| Pull | nothing | dusk triangles sliding outward | nothing | the same triangles sliding inward |
| Bounce | nothing | drooping green fronds, slow slump | nothing | green spring, body raised and bobbing |
| Solidity | faded, like a tree hiding me | faded, with mist at its feet | same as heavy | grey stone base |
| Grip | nothing | ice-blue puddle with glints | nothing | olive goo |
| Loudness | nothing | crossed-out sound arcs | nothing | sound arcs on both sides |
| Weight | floats | floats | cracked ground, things only | cracked ground, foes and players too |
| Speed | cream bubbles, hard to see, things only | hourglass, on everyone | cream lines, hard to see, things only | dark lines, on everyone |
| Size, height, sharpness | clear | unchanged | clear | unchanged |

Checked by eye on sand, field soil, river and ridge, and at 40% strength on sand. To see them: `draw-check.html?laws=pull,bounce&much=0.4&x=2300&y=4400`.

**2. Hidden state is drawn beside the player.**

| Part | What you now see |
|---|---|
| Any change | its ring empties over the last 3 seconds |
| Steal | an open diamond over what I stole from, and a gauge of what I hold |
| Bind | ties fade over their last 3 seconds. Puppets are tied to each other, not to me |
| Tide, Stride | one gauge, with an arrow for which way I'm heading (Stride had none) |
| Store | a number once marks pass six (Patience), and a ring that closes until the second landing |
| Place | the circle's rim empties over its 15 seconds |
| Spread | two dots circle whatever is carrying it |
| Distance | the line where low turns to high, with the colours swapped after a dash, and a post for the Anchor |
| Contrast | a star over the one, and the Idol's reach |
| Orbit | the stone's path |
| Reaction | a white diamond by my feet, which shrinks and refills |
| Dash | an arc at my feet that fills, and a fainter landing spot while I wait |
| Skills | a pin on a Keepsake, and an outline where an Echo will land |

I also see a friend's ties, circles, marks and carriers, fainter where they could be mistaken for mine.

The sixth player now has a mustard cloak. Before, theirs matched the first player's.

**3. Hits answer at once, by size.** A burst, a squash and a shake grow with the harm done. My swing leans in, a dash kicks up dust at both ends, a level throws up gems, and being hurt gives a brief red edge. With reduced motion, the burst and gems hold still, and there is no shake, squash or lean.

**4. Sound.** Bigger blows are louder and deeper. A sound repeated quickly fades to 55% and recovers with a rest. New soft sounds: turned high, turned low, marked, and my reaction going off.

I rendered a minute each of one foe, six foes and woodcutting:

| | Before | Now |
|---|---|---|
| Highest peak (1.0 clips) | 0.38 | 0.42 |
| Clipped samples | 0 | 0 |
| Most voices at once | 6 | 6 |
| Voices dropped, six foes | 16 of 403 | 28 of 465 |
| Loudest single sound | the warning, 0.15 | the warning, 0.15 |

**5. Speed.** Average milliseconds a frame, with six players, six foes and at least 24 changed things, while other sessions were also working:

| Screen | Fight | Wood | Field |
|---|---|---|---|
| 375x812, double density | 3.1 → 3.4 | 3.5 → 4.0 | 3.1 → 3.4 |
| 1280x800 | 3.0 → 3.3 | 4.2 → 4.6 | 3.8 → 4.3 |
| 1600x1000, double density, no graphics chip | 9.7 → 10.9 | 12.3 → 13.4 | not run |
| The same, on this Mac's graphics chip | 2.5 → 1.0 | 1.6 → 1.8 | not run |

The first three rows draw without the graphics chip, so they are the worst case. That large screen is over 8 ms there, and already was. The new signs cost about 10%. On the graphics chip the runs vary by more than the signs cost, so read those as "under 3 ms", not as a speed-up.

## For Luke

- The Steal gauge and the white reaction diamond are always on screen for those powers. Say if they are too much.
- The red edge when hurt is new. It is short and faint, but it is the strongest thing I added.
- Turning things high or low now makes a sound on every hit. It is quiet and tires quickly, but cut `lift` and `sink` in `sound.js` first if an hour of it grates.

## Still wrong or not checked

- **Nobody has heard the sound.** Levels are measured, not listened to.
- Whether any of this tires over a real hour is a guess.
- Everything in the bend table shows on a friend's browser too, except that Keepsake pins and Echo outlines show only to their owner.
- A computer with no working graphics chip and a large, sharp screen will drop frames in a crowd, as it did before.
- Signs over ripe wheat in a full field were only seen in the crowd shots, not one by one.
- In a tight pack, signs overlap. Danger zones and alerts are always drawn on top.

## How it was checked

All 230 tests pass. Every bend and fork, and every movement, was drawn as its owner, as a friend's browser and as the friend's own, 3,762 frames with no errors. Two browsers also joined a real server, and one saw the other's circle. Crowd shots were viewed at 375x812, 1280x800 and 1600x1000, and at 375x812 with reduced motion.
