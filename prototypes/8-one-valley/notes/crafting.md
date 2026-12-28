# Crafting and placing

Numbers come from computer players in Node unless marked "played", which means I did it in the browser. "Before" is the crafting code as I found it.

## 1. What changed, most important first

1. **The cart works.** It never loaded a log that was lying still, because pushing something never gave it any speed. It now loads whatever it touches at once, and stays in front of you through turns. In a weaving 10 second push it was out of hand for 7.9 seconds and is now never out of hand. Six logs from 700 away take 96 seconds by hand and 19 with the cart; the old cart brought home nothing in 240 seconds. A cart that has been slowed now slows its pusher too, instead of being overtaken.
2. **Friends can place things.** The placing preview crashed in a friend's browser. I played making, placing and picking up on a real friends' server: the goods added up exactly.
3. **Placing forgives.** A blocked spot slides up to 56 to the nearest free one. Fences, windbreaks and bridge lengths join end to end. Turning goes in eighths, by where you stand. Nothing solid can go on a ramp, and nothing at all where people arrive.
4. **Picking up takes the one you face.** The panel names it. A loaded cart now tips its logs out rather than putting them in your pack, which used to skip the hauling.
5. **Weak things got a reason to exist**: the raft, bridge, springboard, trap, campfire, lantern and scarecrow. The table has the numbers.
6. **Looks are now something to save for.** The five of them cost 48 food, 5 wood, 1 fish and 2 ore in all. Now it is 295 food, 65 wood, 12 fish and 20 ore. Everything useful costs what it did. By the final rates from `jobs`, at half speed for a person, all five come to about 9 minutes of gathering, plus the walk to the ridge.
7. **The panel says what to do next**: where a missing good comes from, or which bench or fire is needed first.

No recipe, law or power was added or removed. Nothing here adds harm, health, reach or law strength. The raft and bread change walking speed only, bread only while no foe is near.

## All 20 recipes

| Recipe | Cost now | Worth before | Worth now |
|---|---|---|---|
| Workbench | 6 wood | Opens 14 recipes | Same. One tree pays for it |
| Campfire | 4 wood, 2 stone | 30 to 100 health in 24 s, against 40 s resting | 15 s, or 10 s with stew |
| Fence | 3 wood | Three hounds for 20 s: 14 health lost in the open, 0 inside 8 fences | Same, and they join up |
| Plank bridge | 5 wood | Crossed the river with 4 lengths, 3.15 s (wading 5.05 s) | 2 lengths, 3.13 s. Old bridges grow to match |
| Lantern | 2 wood, 2 stone | Nothing at all | Its pointer at the edge of the view leads you back to it |
| Springboard | 8 wood, 2 stone | Cleared a cliff from 25 away, never from 45 | From 45 in all 16 directions |
| Cart | 12 wood, 2 stone | Nothing: it loaded no resting log | 5 times faster hauling |
| Raft | 10 wood | A long river trip in 18.4 s, against 18.0 s on the bank | 12.5 s |
| Sprinkler | 4 wood, 6 stone | Half as much food again | Same. After the slower crops from `jobs`, a plot gives 31 food a minute bare, 45 with one, 54 with two |
| Fish trap | 6 wood, 1 food | Beside a fisher: 3 fish a minute, 0 growth. Alone: 4 fish at most | 3 fish and 11 growth, first-fish bonus left out (by hand 64). Three traps: 11 to 13 fish and 37 growth, so more fish but less growth than by hand. Alone: 6 fish |
| Windbreak | 6 wood, 4 stone | A gust carries you 213 in the open, 32 behind it | Same: already good |
| Scarecrow | 4 wood, 3 food | Fish fled a short way | Beside a trap, 16 fish netted against 9. A loud one draws foes: 0 health lost against 91 |
| Grilled fish | 1 fish | 30 to 100 health in 27.5 s | Same |
| Valley stew | 1 fish, 4 food | 15.3 s | Same, 10.4 s beside a fire |
| Trail bread | 4 food | Walk a quarter faster for two minutes | Same |
| Straw hat | 15 food (was 6) | A look | A look |
| Flower crown | 40 food, 5 wood (was 9 and 1) | A look | A look |
| Red scarf | 60 food, 12 fish (was 8 and 1) | A look | A look |
| Moss cloak | 90 food, 60 wood (was 12 and 4) | A look | A look |
| Ember cloak | 90 food, 20 ore (was 12 and 2) | A look | A look |

Fish that a trap fills with by itself teach nothing. Only fish chased into it do, as they would by hand.

A carted log pays once, on unloading, exactly what a log brought home by hand pays (18 now). A test checks it.

## Powers on made things

I tried every law with every bend, with the cone shape, on every made kind for 6 seconds each. None broke or vanished. Fixed things stay put. Carts can be flung about 1,100, sometimes into the river, and can still be picked up. Changes wore off, except on a few left asleep far away, which keep them until someone returns.

A huge springboard clears the cliff from 45 away in 12 of 16 directions, slightly fewer than a plain one, because its bigger edge throws you sooner. A bouncy one manages all 16.

## 2. For Luke

- Are the dearer looks right? All five come to about 9 minutes of pure gathering, so on their own they may not last an hour of play.
- Ore has one use, the Ember cloak, and stone is plentiful: the dearest thing takes 6. More uses would need new recipes, or dearer old ones. I left both alone.
- Anyone can pick up anyone's things when friends play. Is that what you want?
- Ideas that need your yes, none built: falling in the wild brings you back to your nearest lantern; a scarecrow that also worries hounds; a signpost friends can write on.

## 3. Still wrong or not checked

- There is no key or button in the world for "Pick up", only in the Make panel. I asked `screens` for one; `CRAFTING.nearby(world, hero)` gives the thing.
- A meal half eaten is lost when the page reloads.
- Standing among several made things sets off the "when crowded" reaction, so your own camp keeps firing your power. That belongs to `reactions.js`.
- The gathering times are worked out from computer players, not timed with a person.
- Played in the browser: making all 20; eating all three foods; using the cart, springboard, raft, trap, food and looks; save and reload; touch placing. Not played: a real gamepad, a real phone, or two people at once. Sprinkler, windbreak, scarecrow and fence effects were measured, not played.
- The panel was checked at 1280x800, 768x1024 and 375x812.
- The rate at which the cart helps comes from one computer player with one power.
- Full tests, last run: 212 of 214 passed, with all 31 crafting tests passing. The two failures, "Echo is weaker than the hit" and "Linger keeps a change longer", are skill tests in files others were editing. The fallen friend test that failed earlier now passes.
