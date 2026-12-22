# Levels: what was added

Keep or cut each line.

## The town
- You start in a town, and come back to it after leaving, falling or winning.
- Three gates, one for each trip. Standing in one shows who is ready.
- One player alone leaves after 1.5 seconds. With friends, the gate waits at most 6 seconds, then takes whoever is in it.
- A trip under way can be joined through its gate, and friends can be on different trips at once.
- Practice dummies that come back, and an archer that only shoots if your power needs you to be hurt. Nothing in the town can harm you.
- A well that gives you a new random power, back at level 1.
- A spot for the elder. It does nothing until Gameplay's choices are merged.

## Ways to win a fight
- Hold: stand in a circle until it fills, then the next one opens.
- Break: smash the dens. A new one opens for each one smashed.
- Escort: stay by a cart while it rolls. It stops when foes are close to it.
- Each circle or den heals everyone by a quarter.
- Finishing early still pays for the foes that never came, so nobody misses a level.

## The cliff fort
- The path: break the dens.
- The bridge: hold four circles, with a hole in the middle.
- The courtyard: stones fall, with a warning first.
- The cliff top: the Ram, as before.

## The old mine
- The tunnels: break the dens, with carts that roll into foes when you hit or push them.
- The long track: escort a cart under falling rock.
- The pillar hall: waves of foes, carts and a shaft.
- The deep hall: the Digger.

## The high pass
- The frozen lake: hold three circles on ice, where everyone slides.
- The windy ledge: escort a cart through gusts. Light things blow far, heavy things hardly move, and rocks give shelter.
- The boulder slope: break the dens while boulders roll down marked lanes.
- The summit: the Giant, with ice and wind.

## Everywhere
- Foes walk round walls instead of into them.
- Anyone sealed inside a gap is moved out after a moment.

## For Art
- Themes: `fort`, `mine`, `pass`, `town`.
- Ground: `ice`, `wind`, `fall`, `boulders`, plus `rails` and `thin`. Bodies: `cart`, `boulder`, `den`, and a falling `rock`. `draw-ground.js` draws all of these plainly.
- Decor, not drawn at all yet:
  - Fort: `tuft`, `banner`, `bones`, `barrel`
  - Mine: `lamp`, `beam`, `crystal`, `bones`, `barrow`
  - Pass: `pine`, `snow`, `cairn`, `flag`, `bones`
  - Town: `house`, `tree`, `lamp`, `bench`, `flag`, `crate`, `well`, `flowers`

## Changes in files Levels doesn't own
- `trip.js`: takes any trip or place, and asks the ground and goals when the next wave may come.
- `wire.js`: also copies the goal, and has the same "send less" lines as Gameplay's branch.
- `bot.js`: finds its way, meets goals and leaves warned spots. Balancing's version should win a merge, but it needs `wayFor` and `errandOf` to finish these trips.
- `server.js`, `line.js`, `page.js`, `index.html`, `friend.js`: send each player their own world and open on the town. Polish's versions should win a merge, but the server must send each player `room.worldOf(seat)`.
- `draw.js`: two lines that call `draw-ground.js`.
- `compare-levels.js`, `trip.test.js`, `test.sh`: use `TRIPS`, and run the new tests.

## Checked
- All 172 tests pass. In them a computer player wins each trip alone and as four.
- Computer players that can't fall finish every trip with every law, alone and as four.
- In the browser with two pretend friends: the town, the tunnels and the frozen lake.

## Weak or unchecked
- The Digger and Giant are the Ram for now. Their halls and props are untested with the real bosses.
- The new foes aren't in any wave that has been played, because they are on Gameplay's branch.
- Balance is rough. Alone at level 1 the computer player won 10 of 18 forts, 4 of 18 mines and 5 of 18 passes. Most mine falls are at the boss.
- The other new places weren't looked at in the browser. Nobody has played on a phone.
- The comparison tools in `test.sh` were not run.
- Nothing has been tested together with the other groups' branches.
