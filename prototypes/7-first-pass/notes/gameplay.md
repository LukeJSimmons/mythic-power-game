# Gameplay

Branch `claude/v7-gameplay-ec8044`. Keep or cut each line.

## Foes
- [ ] **Shield** (`shield`): blocks hits from the front and covers archers, hurlers and drummers. Turns slowly, so get behind it.
- [ ] **Hurler** (`hurler`): throws boulders at a marked spot. The boulders stay, and you can use them.
- [ ] **Drummer** (`drummer`): foes near it move and attack faster until it falls.
- [ ] **Burrower** (`burrower`): travels under the ground and bursts up where the circle shows. Hitting the mound digs it up.

## Bosses
- [ ] **The Digger** (`digger`, mine): tunnels, bursts up, brings down the roof. Lure it into the roof props.
- [ ] **The Giant** (`giant`, mountain pass): stomps and throws boulders. Lure it onto the cracked ground.
- [ ] Both have three phases, and take less from one huge burst of damage.
- [ ] A boss held floating or ghostly for 3 seconds shrugs it off for 4.5 seconds.
- [ ] The Ram loses exactly a third of its health from a cliff fall. Before, one fall at level 6 killed it.

## Playing together
- [ ] **Rescue**: 20 seconds to reach a downed friend. The clock stops while you help, more helpers are faster, and being hurt sets you back.
- [ ] A downed player can crawl. After a rescue both are safe for 1.5 seconds, the helper heals 15 and nearby foes are thrown back.
- [ ] If nobody comes, you're out until the place is clear or the boss gets angry.
- [ ] **Together**: hit a foe a friend's power has changed for half as much harm again. Both heal 5.
- [ ] Friends' powers do a quarter harm to you, and their effects last at most 1.5 seconds.

## Choices after level 6
Each later trip won opens one pair at home. A choice stays with the player, even with a new power.
- [ ] **Again** (every third hit lands twice) or **Wake** (a hit goes off where you landed)
- [ ] **Linger** (effects last twice as long) or **Hand over** (effects jump to the next foe)
- [ ] **Outnumbered** (stronger in a crowd) or **One on one** (twice as strong against one foe)
- [ ] **Second wind** (get back up once in each place) or **Thirst** (each foe felled heals you)

## Measured
- All 190 tests pass, including copies matching for 1 to 6 players.
- 36 powers at level 6, one computer player that can't fall, goal 45 to 90 seconds:

| Boss | Way of playing | Middle | Range | In goal |
|---|---|---|---|---|
| Digger, 6000 health | plain | 61 s | 35 to 140 | 27 of 36 |
| Digger, 6000 health | luring | 51 s | 29 to 100 | 25 of 36 |
| Giant | plain | 61 s | 32 to 99 | 31 of 36 |
| Giant | luring | 55 s | 36 to 76 | 31 of 36 |

- Six players on the Digger: about 71 KB a second to each browser, 169 KB in the busiest second.

## Weak
- About a quarter of powers fall outside the Digger's time goal.
- Some powers, pull with spread most of all, take a lot of harm from bosses.
- The computer player never helps a friend up, so nobody has measured how hard rescues are.
- The choices panel in `page.js` and `index.html` is a stopgap until Polish and Levels show `hero.offer`.
- The home screen says "the Ram has fallen" after any win.

## Seen in the browser
Home choices, hurlers, drummers, burrower mounds, both bosses with their warning circles, a rescue under way, and being out of the fight. No console errors.

**Not seen:** the shield's guard up close, a burrower bursting out, a rescue finishing, the "together" sign, roof falls, a boss falling to its weakness, a phone, more than two players. No person has played any of it.

## For Art
All drawn plainly in `draw-foes.js` for now.
- **Kinds:** `shield`, `hurler`, `drummer`, `burrower`, `digger`, `giant`.
- **`mood`:** shield `guard`, `open`; drummer `drum`, `hushed`, `lost`; burrower `up`, `dive`, `under`, `rise`; digger `wait`, `dive`, `hunt`, `rise`, `roof`; giant `wait`, `stomp`, `lift`.
- **On foes:** `warns` (list of `x`, `y`, `r`, `at`), `under`, `drummed`, `beat` (drum reach), `sunkUntil`, `together`.
- **On rocks:** `isBoulder`, `thrown`, `turned`.
- **On heroes:** `down`, `helped`, `needs`, `losesAt`, `out`.
- **`timers`:** `safe`, `stunned`, `blocked`, `rocked`.
- **In places:** `place.thin` (cracked ground), posts with `isProp`.
- **Mark type:** `together`. `burst` is reused for rescues.
- **Words:** Blocked, Dug up!, Together!, Shrugs it off!, Cracked!, Fell through!, The roof fell on it!, Second wind!, Out of the fight.
