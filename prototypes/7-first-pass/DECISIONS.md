# Decisions and findings

From the version 7 run, 22 December 2026. `KEEP-OR-CUT.md` lists every addition, and `notes/` has each group's own details.

## Decided by Luke

- One big pass, built by six groups at once: powers, gameplay, levels, art, polish and balancing. They could choose new parts without asking.
- It must be free to play with a few friends, with no paid hosting. Running it from one computer on the Wi-Fi is fine.
- Six big levels, not ten small ones, and foes that are smarter, not just tougher.
- A failed trip keeps what you earned.

His first word on it, after a short play: "crazy how much we could add in such a short time." He means to play more. He hasn't kept or cut anything yet.

## Decided by Claude, open to change

| Decision | Why |
|---|---|
| One computer runs the game, and browsers only show it | Nobody's copy can disagree, and friends install nothing |
| No packages or outside services | Free, and nothing to set up except Node |
| Each player's page guesses their own movement | Moving feels instant even on slow Wi-Fi |
| A tunnel for friends elsewhere is written down, not switched on | It opens the computer to the internet, so it's Luke's choice |
| Everyone's seat waits 15 minutes | Phones sleep, and Wi-Fi drops |
| Choices after level 6 belong to the player, not the power | They survive a new power from the well |
| The well puts you back at level 1 | Otherwise the best power is a free pick |
| No Trade or Swap bend | They felt the same as Steal and Contrast |
| Friends' powers do a quarter harm to you | Chaos stays funny without friends killing each other |
| A cliff fall costs the Ram a sixth of its health, whatever your level | One fall was killing it outright |

## Balance now

`growth.js` holds the numbers for levels and group size.

For each extra player there are 80% more foes with 35% more health. A boss gains 150% health, and hits on heroes are 25% harder. A boss's falls and collapses hurt it less, too.

Computer players that dodge fairly well, first trip. Each figure comes from only four to seven trips, so it could be far out:

| Players | Fort | Mine | Pass |
|---|---|---|---|
| 1 | 57% | 60% | 40% |
| 2 | 100% | 80% | 60% |
| 3 | 100% | 75% | 80% |
| 4 | 67% | 50% | 40% |
| 6 | 83% | 50% | 80% |

An earlier and larger run, before the last change to groups, had the pass too hard for one player on later trips and for skilled players. It hasn't been measured again.

## Found while joining

- A message exactly 127 characters long dropped the player. Each group's tests passed, because none sent that length. `sockets.test.js` now does.
- Groups won every trip until bosses' falls were scaled as well as their health. More foes alone did little.
- Trips that never ended were the computer player's fault: it stuck between waypoints, dashed away before hitting, or kept a foe floating out of reach. Check the computer player before changing the game.
- Two groups each named a thing `EDGE`, and a file one group renamed broke another's tests. `page.test.js` caught the first.

## Known weak spots

- The boulder slope takes about 25 seconds, under the 30 wanted.
- Some powers are slow to win with, above all Weight or Solidity with Spread or Orbit.
- With three grown players the screen gets very busy.
- Number keys in the test tools reach only some laws and shapes, and the ally menu lists hundreds of powers.
- A brute's slam hits only heroes, even when it has turned on a loud foe.

## Never checked

A real phone, a second device on the Wi-Fi, a controller, the sound by ear, the tunnel, and more than three players in the browser.

## Next

Luke decided on 22 December 2026 not to change version 7 further. His verdicts and feedback, in `KEEP-OR-CUT.md` and `FEEDBACK.md`, are for the next fresh start. Whether `version-7` goes into `main` is still his to decide.
