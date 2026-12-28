# Bends, shapes, movements, reactions and skills

Numbers come from computer players in Node unless marked "played", which means I did it in the browser. Before and after both use the same engine, so the changes from `laws` count on both sides. Each side is 1,440 runs of random powers over cutting, farming, mining, hauling, fishing and hunting. 1.00 is the middle. Treat gaps under about 0.1 as chance. "Pay" is growth earned a minute.

## 1. What changed, most important first

1. **Kick off works.** It was the one truly weak movement: it did 5 harm and threw me 324 back, out of reach. It now does 14 and hops back 167. Pay 0.70 to 0.98.
2. **Store works.** Its marks did nothing until the dash, and then only shoved, which rooted things ignore. Each mark now also strikes when it goes off, and they go off sooner (0.7 seconds, was 1.1). Pay 0.82 to 1.05.
3. **Lost dashes, found while playing.** The page threw away any press that fell between two steps of the world. By simulation that is half of all dashes on a 120 Hz screen and 4% at 60 Hz. It is in `page.js`, so I told `screens`, who has fixed it. Playing afterwards, all 29 presses landed.
4. **Shapes are closer.** Cone, ring, line, throw and wall cover more ground. The wall is thicker, so it hits things nearer and further than its middle. The loop no longer has a hole in its middle, where it used to miss what I aimed at. Halo and wave are untouched.
5. **Skills are closer.** Reach is weaker, and Hold and Self now do something. The table is below.
   - **Linger**: what stays changed also slowly wears away. It also now works with Place and Distance, where it did nothing.
   - **A taste**: stronger, and it now works with Tide, Stride and Steal, where it did nothing.
   - **Second nature**: the dash also strikes what it passes through.
   - **Broad** and **Echo**: smaller. Broad said "a third more" but gave 77% more ground. It now gives about half as much again, and says so.
6. **Steal**: one theft is enough to change me. Stealing from something a friend had already emptied used to cost me; it no longer does.
7. **Place**: hitting inside a circle keeps it going, and circles are a little bigger.
8. **Ricochet** hits harder, 6 to 9.
9. **A player alone is never dealt Ally.** Only a hurt friend sets it off, so one new solo player in eight had a dead part.
10. **Dashes reach what floats.** At level 10, light things float at about 85, and kick off, dive, whirl and ricochet missed them entirely. Now they strike them, as clicks do. A ghostly hero's kick off lands too, at three quarters strength. (Found by `laws`.)
11. **Spread is over four times cheaper to run** (0.36 to 0.08 ms a step in my test) and spreads just as before. With six players it had been the biggest cost on the server. (Found and mostly written by `friends`.)
12. **Words.** Kick off, dive, whirl and charge say what happens to rooted and to loose things. Store, Place, Bind, Ally and the changed skills say what they do.

### Bends

| Bend | Before | After |
|---|---|---|
| Spread | 1.11 | 1.08 |
| Orbit | 1.06 | 1.08 |
| Bind | 1.06 | 1.07 |
| Store | 0.82 | 1.05 |
| Contrast | 1.07 | 1.04 |
| Place | 0.98 | 0.98 |
| Stride | 1.01 | 0.95 |
| Tide | 0.96 | 0.95 |
| Distance | 0.96 | 0.90 |
| Steal | 0.95 | 0.88 |

Place was never really ahead. Its partners in the old script, Halo and Dive, were.

### Shapes

| Shape | Before | After |
|---|---|---|
| Halo | 1.27 | 1.21 |
| Wave | 1.21 | 1.14 |
| Loop | 1.07 | 1.00 |
| Line | 0.92 | 0.98 |
| Ring | 0.92 | 0.94 |
| Cone | 0.85 | 0.91 |
| Wall | 0.85 | 0.91 |
| Throw | 0.83 | 0.82 |

### Movements

| Movement | Before | After |
|---|---|---|
| Reel | 1.12 | 1.09 |
| Whirl | 1.03 | 1.03 |
| Charge | 1.05 | 1.02 |
| Dive | 1.06 | 1.00 |
| Kick off | 0.70 | 0.98 |
| Leap | 1.04 | 0.98 |
| Rush | 1.01 | 0.96 |
| Ricochet | 0.92 | 0.91 |

### Reactions

| Reaction | Before | After | Goes off per minute in peace |
|---|---|---|---|
| Fallen | 1.04 | 1.07 | 33 |
| None | 1.09 | 1.06 | Never, but hits come faster |
| Crowd | 1.07 | 1.06 | 55 |
| Impact | 1.05 | 1.02 | 14 |
| Landing | 0.98 | 0.99 | 19 |
| Dodge | 0.95 | 0.95 | 0 |
| Struck | 0.91 | 0.92 | 0.7 |
| Ally | 0.91 | 0.92 | 0 (tested alone) |

### Skills: a whole branch at level 10, against no skills

Cutting, farming and mining. "Before" is 60 runs a job, so these are rougher.

| Branch | Before | After |
|---|---|---|
| Reach | 1.62, 1.47, 1.66 | 1.39, 1.61, 1.35 |
| Hold | 0.98, 1.03, 1.01 | 1.06, 1.21, 1.15 |
| Force | 1.34, 1.11, 1.29 | 1.27, 1.13, 1.17 |
| Self | 1.02, 1.00, 1.03 | 1.04, 1.09, 1.05 |
| Share | 1.45, 1.06, 1.22 | 1.32, 1.16, 1.24 |

Hauling, fishing and hunting, after only: Reach 1.34, 1.32, 1.20. Hold 1.08, 1.32, 1.13. Force 0.94, 1.34, 1.05. Self 1.04, 1.15, 1.05. Share 1.18, 1.38, 1.04. Hold also keeps 20 to 45% more things changed at once.

### How they feel

- **Played**: all ten bends, all eight shapes and all eight movements at level 1, one mix each. The first click showed something each time. A sharp or tall power felled its first tree within two clicks and a dash.
- Time from click to hit: at once, except throw (0.33 seconds), wave (up to 0.37) and loop (up to 0.25).
- Time out of my control in a dash: reel 0.30 seconds, dive and ricochet 0.43, rush and kick off 0.47, whirl 0.58, charge 0.88, leap 1.02.

## 2. For Luke

1. **Linger now wears things away** (about 1.3 health a second). This is the biggest stretch of a skill's idea. Longer changes alone never paid, because things broke first. To undo it, remove `wears` and the `step` in Linger, and the end of its text.
2. **Second nature's dash now does harm** (12). The same question applies.
3. **Store's marks now do harm** (4 each, up to three). They only shoved before.
4. **Struck and Dodge need danger**, so in peace they do nothing at all. They lose little pay, but they are dull. Two ideas, not built: hit a little faster while waiting, like None; or let a blow from a falling tree or rolling boulder, or a dash close past one, set them off.
5. **Ally** still exists for friends, old saves and the test menu. A solo player who already has it keeps it.
6. Version 7's forks, "mastered" lines and lessons are still in the code, but players never see them. They could go.

## 3. Still wrong or not checked

- The tables were measured before the last two fixes, dashes reaching what floats and the faster Spread. Neither should move level 1 pay.
- **Halo is still the best shape and throw the weakest.** Throw is worst at hauling (0.41), since the log has moved by the time it lands. I left it, as it reaches furthest.
- **Steal and Distance came out slightly lower.** Both are within chance, but they are now the lowest bends.
- **Self is still the least paid branch.** Taste also makes me low when I turn things low, which can slow my work.
- **Dodge** was measured with computer players who never dodge on purpose, so I can't say how it feels in a fight.
- Reactions were not played, only tested and measured. Of the skills, I played Linger, Keepsake, A taste, Wayfarer and Second nature with one power. The playing was short: a few clicks and a dash each, in the meadow, with a mouse and keys. No fights, touch or gamepad.
- Two heroes with different powers and every skill on one spot: 12 pairs run in the tests without a fault. The other pairs are not checked.
- `look` has drawn Stride's bar, as I asked. It says Distance's ring is drawn too, and swaps sides after a dash. I haven't checked that one myself.
