# Jobs, danger and the map: notes for Luke

Numbers come from computer players in Node unless marked "played", which means I did it in the browser. "Before" is the game as I found it. "After" also includes the law, bend and skill changes other sessions had made by then.

## What changed

**1. The jobs now pay about the same, and danger pays more.** Growth a minute, middle of 100 random powers for each job:

| Job | Level 1 before | Level 1 now | Level 10 before | Level 10 now |
|---|---|---|---|---|
| Woodcutting, felling only | 247 | 190 | 320 | 244 |
| Woodcutting, logs brought home whole | 124 | 177 | 135 | 186 |
| Hauling logs already felled | 76 | 286 | 80 | 242 |
| Farming | about 900 for the first minute, then almost nothing | 187 | same | 234 |
| Fishing | 180 | 189 | 204 | 251 |
| Mining on the hill | 202 | 202 | 254 | 276 |
| Hunting | 190 | 253 | 265 | 312 |
| The ridge, with falls counted | 184 | 219 | 288 | 325 |

- No power earned nothing at any job.
- The spread between powers is still wide. Within one job the best tenth earn two to four times the worst tenth, and more for hauling.
- The farming "before" is an estimate from a ripe field. The measuring script used to start in an unripe one, which made farming look poor (120).
- Pay now: tree 1.8 (was 3), log home 18 (12), crop 1.2 (2.5), fish 3.7 (4), boulder 5 (6). Ore and ordinary foes start from what they did.

**2. Farming is work now.** Crops had 1 health, so one swing emptied a field, about 500 food a minute. Now:
- A crop takes 4 hits at level 1 and 3 at level 10.
- It gives 1 food, not 3.
- Crops stand further apart: 706 plots, was 994. Only new valleys get the wider fields.
- They regrow in 2 minutes, was 3.

**3. A log can reach home whole.** One dash, or a hit from half the laws, used to smash it. Logs are now three times as tough and slide more easily. From 1,400 steps away, walking one home takes about 25 seconds, hitting it 3 to 18, dashing about 5. That is bearable without a cart.

**4. The old brute is a real fight, and pays everyone.**
- Its health is 432, was 306, plus 60% for each friend nearby.
- Everyone within reach is paid. Before, only the last to touch it was.
- At level 2 most powers win by dodging, in about 25 to 75 seconds. Standing still loses in about 9.
- Played: its red ring is clear, and I won in 24 seconds unhurt.

**5. Friends meet bigger groups.** Foes come in groups sized for the players nearby. On the ridge at level 3, over 45 seconds a run:

| Players | Foes met, each a minute | Earned, each a minute | Falls, each a minute |
|---|---|---|---|
| 1 | 8 | 126 | 0.07 |
| 2 | 6 | 101 | 0 |
| 4 | 8 | 126 | 0 |
| 6 | 13 | 168 | 0 |

**6. Smaller fixes.**
- A dead foe's red warning goes away with it.
- The extra pay for beating foes in the most dangerous places tops out at 70%, was 95%, so the ridge leads without running away.
- Fish and boulders regrow a little sooner, and trees in 3 minutes, was 4.
- Logs no longer pile up for ever. When a tree falls among more than 24 logs, the one farthest from any player breaks into loose wood. Logs left alone never vanish with time.
- A light hero can walk against the ridge wind. Before, a gust pushed them back 146 in a second.
- Six boulders fill the emptiest walk, before the first ramp. The largest bare gap fell from 715 to 546.
- The measuring script can now test any level, skills and extra pairings, and has two new jobs: logs brought home, and the ridge.

**Checked and left alone**
- **Mining crashes** pay off: a rush breaks a boulder in half a second, hitting takes about 3.
- **Falling** costs the trip. Played: I fell, went back, and picked up everything I had dropped. It lies there for 10 minutes.
- **The map** has nowhere unreachable or stuck.

## Time to each level

Steady work, all jobs mixed. A person is taken as half to two thirds as fast as the script, which is a guess.

| Level | Growth needed | Script | A person |
|---|---|---|---|
| 2 | 400 | 2 min | 3 to 4 min |
| 3 | 1,600 | 8 min | 12 to 16 min |
| 4 | 4,100 | 19 min | 30 to 40 min |
| 5 | 8,600 | 40 min | 1 to 1¼ h |
| 6 | 15,600 | 1¼ h | 1¾ to 2¼ h |
| 7 | 26,100 | 2 h | 3 to 4 h |
| 8 | 41,100 | 3 h | 4½ to 6 h |
| 9 | 61,600 | 4¼ h | 6½ to 8½ h |
| 10 | 88,600 | 6 h | 9 to 12 h |

I did not change what levels cost. First-time rewards add about 350 early on, which the table leaves out. So someone with 30 minutes should reach level 3 and perhaps level 4. That fits the slow total, so the two goals don't conflict.

## For Luke

**Choices you may overrule**
- Crops at 4 hits for 1 food. If farming feels slow, lower `CROP_HEALTH` in `things.js` first.
- Felling pays less than before, so that no safe job is far ahead.
- The old brute's extra health, and paying everyone near it.
- Bigger groups for friends.

**Needs your yes**
- **Ore has one use,** the Ember cloak. The ridge gives far more than that needs. More uses would mean new recipes.
- **Ordinary foes pay only the last player to touch them.** The old brute no longer works that way. Should the rest pay everyone who helped?

## Still wrong or not checked

- **Fields and fish may run short with six players** all doing the same job at full speed. I worked this out from regrowth times and didn't play it.
- **A few powers still lose to the old brute when dodging,** and two that use up or spread solidity took over four minutes.
- **The ridge pays only slightly more than hunting,** because a level 1 player falls there and loses the trip.
- **At level 8 with six players I once counted 20 foes at once.** Nobody fell. It fits the rule: with six players, up to 6 can be left standing when three new groups of up to 5 arrive. It may look like a lot on screen, and I haven't seen it in the browser.
- **Group numbers come from computer players.** No group of people has tried it.
- **`BALANCE.md` still has the old pay figures.**

Last full run: 212 of 214 tests passed. The two failures, Echo and Linger in `skills.test.js`, are skill numbers the `bends` session was still changing. The skill tests moved from `growth.test.js` to that file. Pay was measured before `bends` made the small shapes bigger, which may raise it by about 10%.
