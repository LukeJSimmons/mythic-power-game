# Balancing

All numbers here come from computer players, not people. They show what is far out of line. They can't say whether it is fun, and real players will do better or worse than them.

## The tools

- `bot.js`: computer players. `clumsy` never dodges. `fair` reacts in about a quarter second and misses some warnings. `practised` is a fair player who has learnt a little. `skilled` misses almost nothing. They try each power out in an empty room and keep the habit that hurts most, so new parts need nothing. `playBot(world, hero)` is clumsy, and `playBot(world, hero, true)` is fair.
- `measure.js`: samples powers until every pair of parts is covered, then prints tables and what is out of range. Add `trips`, `levels`, `parts`, `party` or `hits` for one piece. Options: `--trip mine`, `--players 4`, `--skill skilled`, `--only pull`, `--seconds 200`, `--jobs 4`, `--seed 2`.
- `test.sh`: every test on four processes, then a 40 second measure. `./test.sh 200` measures for longer.

## Final balance after merging

1. Run `node --test *.test.js`.
2. Run `node measure.js --seconds 200 --trip fort`, then the same for `mine` and `pass`. If it says fewer runs finished than planned, the computer was busy: give it longer before believing it. It took 127 seconds here. With 50 seconds on a busy computer only 59 of 466 runs finished.
3. Change numbers in `growth.js` first, one at a time, and run again with another `--seed`.

Look first at:
1. **Groups.** Two or more players win far too often. Probable cause: only two to four hounds bite at once in the whole fight, however many players there are. Try counting the pack for each player in the hound's `think` (`nearestTo(one, standing heroes) === target`), then `PARTY`. This was not tried.
2. **Boss health.** The Digger and Giant were given about the old Ram's health (6000 and 5600). The Ram needed 14000 to last a minute, so expect both to be short.
3. **Skilled players losing to the Ram.** Check whether that is the bot or the Ram before making it easier.

## Against the targets (the fort, 466 runs, 22 December 2026)

| Target | Result | |
|---|---|---|
| Fair, first trip: about half | 61% of 122 | Just over |
| Fair, third trip: most | 78% of 41 | Met |
| Clumsy: loses more than half | wins 23% of 61 | Met |
| Skilled: nearly always wins | 80% of 61 | Missed, over half of the losses are to the Ram |
| Each level adds a quarter | 37, 20, 82, 22, 32% | Missed at levels 3 (movement) and 5 (bend) |
| No part under half or over twice its list | x0.57 to x1.37 | Met; bind is lowest |
| Hound: 4 hits, then 2 by the third place | 4, and 2 from level 4 | Met |
| Fights 30 to 75 seconds | 32, 29, 39 | The bridge is one second short |
| Boss 45 to 90 seconds | 60 on average | Met |
| Groups about as hard as one | alone 45%; two 75%, three 90%, four 90%, six 95% | Missed, 20 trips each |

Each part had 19 to 32 trips, so a part's win rate can be 20 points out by luck. Third trips use the `practised` player. That is my guess at how people learn, and part of why the third trip looks better.

## Changes in files I don't own

- `trip.js`: harm from the edge no longer grows with level. One fall was killing the Ram outright once a player had grown. A fall now costs it a sixth, not a third. After the merge this belongs in `strengthOf` and the Ram's `goOver` in `ram.js`.
- `world.js`: the Ram's health is 14000, was 5200. After the merge this belongs in `ram.js`.
- `trip.test.js`: the Ram tests follow those two changes.

`growth.js` is unchanged.

## Not checked

- The new foes, bosses, trips and parts. `TRIPS`, `warns`, `errandOf` and `out` are supported from the other groups' notes, but were never run with their code.
- `friend.js` against a live server.
- One clumsy trip in 466 runs never ended: on the bridge, with a hound left in the far top corner.
- `test.sh` no longer runs `compare.js`, `compare-trip.js` and `compare-levels.js`. `measure.js` covers every part and pair, but picks forks at random and doesn't use the old wave arena. The three files still work by hand.
