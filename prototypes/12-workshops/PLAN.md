# Version 8: one valley

Written 23 December 2026. A first pass is now built but not reviewed; see `HANDOFF.md`. Everything under "Proposed" needs Luke's yes, and he approves each new skill or part before it is added.

**The question it answers:** is using your power on a tree as fun as using it on a foe?

## Decided by Luke

- One valley with no stages: a safe home, a field, a wood, a river, a rocky hill and one dangerous edge.
- Woodcutting, farming, fishing and mining, all done with the same hit and dash as fighting.
- Physics decides what a power does to things. Everyone can do everything, each in their own way.
- Power grows all the time, from results, with a bonus for firsts.
- Every level makes the power slightly stronger and gives one skill point.
- The skill tree's branches are what changes: Reach, Hold, Force, Self and Share. Points can be moved.
- No gear that changes strength.
- Falling sends you home and leaves what you carried where you fell. Growth is never lost.
- Biomes differ in their physics, not only their look.
- Flat, clean shapes seen from above, in a very clean and warm palette.
- All the parts he kept from version 7, with Contrast, Orbit and Ricochet changed as agreed and Stillness gone: 51,200 powers.
- The map is planned by hand, and rules fill in the trees, rocks and creatures.
- Up to about six friends, on Luke's computer. An always-on online server is the end goal.

**Waits for later:** trading, plots and building, more biomes, crafting, player trade and the online server.

## Luke's verdicts from playing, 23 December 2026

- "you should not be able to destroy placed objects with your usual attack." Built: nothing breaks a made thing any more. Powers still change and move them, and Pick up is how they're cleared.
- "the skill tree should be reworked to be an actual skill tree look with upgrades unlocking better upgrades further on. we can integrate the base power description too." He was shown the tree with six new skills and said "Build it". Built.
- "massively slow down levelling, so it takes more work to level up." Built: about eleven times the work in all, four times for the first level and thirteen for the last. The exact numbers are Claude's, not his.
- "items also seem to be launching extremely far from the player when they break them [...] i was spamming click when harvesting the fields." Fixed: a hit no longer shoves dropped goods.
- "dropped goods should still obey powers and pulls, so you can affect them with things like bounce or pull. but they shouldnt launch away when you hit them." Built.
- "tide has no visual idicator, so its hard to see where youre at." Built: a bar beside you, with the two ends named, an arrow for which way you're swinging, and a pause sign while a dash holds it.
- "sharpness has no indicator of whether something is blunt or sharp." Built: spikes on sharp things, clay pads on blunt ones.
- "sharpness seems to be damaging itself for a tide one." Fixed: sharp things cut heroes who touched them, and only heroes can sharpen things. Now they never cut a hero. Being blunt still means foes' shoves bruise you.
- "drop the borders from the sharp and blunt objects." Built.
- "I want to get this ready to pass to playtesters [...] take special notice to ensure that powers feel good to use and are all useful. also be sure that crafting and placing work and add value to the game." Built, and waiting for his review. What changed is in `notes/`, and the choices he may want to overrule are in `HANDOFF.md`.

## Proposed: how each activity works

Trees, crops, fish and rocks are bodies with weight, size, speed and the rest, just like foes.

| Activity | With any power | Where physics takes over |
|---|---|---|
| Woodcutting | Hit a tree until it falls away from you, then get the log home | A falling tree knocks down what it lands on. Whole logs pay more than broken ones, so moving them matters |
| Farming | Hit bare soil to plant, and ripe crops to harvest. Hitting unripe crops never harms them, so powers can land | Ripening follows a crop's speed, and food follows its size |
| Fishing | Fish swim in shoals and flee noise. Shove one onto the bank to catch it | Anything that moves, slows, quietens or grips a fish helps |
| Mining | Hit rock until it breaks | Hard crashes break rock far faster, and some ore sits inside solid rock |

Small things are picked up by walking over them. Logs and boulders are pushed, dragged or thrown.

**One job per law.** Each law should be excellent at one of these: weight hauls, size and speed farm, pull and grip fish, height and sharpness cut wood, and bounce, solidity and loudness mine.

## Proposed: parts that only know about foes

In version 7, some parts look for foes by name, so they would do little in a field.

- **Bends:** Steal, Spread, Distance and Contrast, and some forks, look for foes when they reach past what was hit. They should look for anything loose.
- **Fall:** goes off when a tree, rock or foe falls.
- **Crowd:** goes off near three of anything loose, not only foes.
- **Struck, Dodge and Ally:** still need danger, so these players get nothing extra on a farm. Suggested: leave them as they are, and see whether anyone minds.
- **Forks:** left out, because the skill tree now does their job. Their ideas could return as skills.

## Proposed: growth

- Ten levels, each costing more than the last.
- Everything pays into one growth bar. A minute of any activity should pay about the same, with danger paying somewhat more.
- The first of each creature, crop, place and feat pays a bonus.
- Points are moved at home, free in this prototype.

**The skill tree, approved by Luke on 23 December 2026.** Your power is the root, and its description sits there. Each skill opens the next. The last in a branch costs two points and the rest cost one. Nine points at most, which finishes two branches with one left over. A skill can't be taken back while another rests on it. Saved skills that don't fit the tree come back as points. Each skill's words follow your own power.

| Branch | Skill | Needs | Points | What it does |
|---|---|---|---|---|
| Reach | Broad | | 1 | My hits cover more ground |
| Reach | Echo | Broad | 1 | My hit lands again in the same spot, a moment later |
| Reach | Ripple | Echo | 2 | My echo reaches far wider than the hit that made it |
| Hold | Linger | | 1 | What I change stays changed longer |
| Hold | Keepsake | Linger | 1 | The last thing I changed stays changed until I change another |
| Hold | Collection | Keepsake | 2 | The last three things stay changed |
| Force | Deeper | | 1 | Hitting the same thing again pushes my law further |
| Force | Rebound | Deeper | 1 | When my change ends, it swings briefly the other way |
| Force | Snapback | Rebound | 2 | What swings back bursts and shoves everything near it |
| Self | A taste | | 1 | I gain a little of what I give |
| Self | Wayfarer | A taste | 1 | Away from danger, what my power does to me lasts far longer |
| Self | Second nature | Wayfarer | 2 | While I'm changed, my dash changes what I pass through |
| Share | Hand on | | 1 | When something I changed breaks, falls or is harvested, the change jumps once to the next thing |
| Share | Chain | Hand on | 1 | It can be handed on again, twice as far |
| Share | Cascade | Chain | 2 | It jumps to three things at once |
| Share | Together | Hand on | 1 | My power does more to things a friend has changed |

## Proposed: the valley

- **Danger rises with distance.** No foes near home, a few hounds in the far wood, then hounds, archers and brutes on the edge.
- **The edge is a windy ridge,** using version 7's wind. Light things blow away and heavy ones hold. It's the first test of biomes made from physics.
- **Size:** about a minute to walk across, so moving quickly is worth something.
- Rare trees, ore and fish sit nearer the danger.

## The look, approved by Luke as a starting point

- Ground is pale and quiet. Strong colour is saved for powers and danger, so a warm world doesn't hide them.
- Every kind of thing has one outline, always. Nothing has texture.
- Starting palette: cream `#F6EAD2`, wheat `#E8BE6A`, clay `#C9785A`, olive `#93A06A`, bark `#6B4A3C`, river `#86B3AA`.
- Drawn in `look/valley.svg`, made by `look/draw-valley.js`. Luke, 23 December 2026: "thats fantastic! thats good enough to start with".
- Shapes: friendly things are round, foes are pointed, stone is faceted. Everything has one flat colour, one lighter patch and a soft shadow.
- Signals: magenta `#A8327D` for high, deep blue `#1F6FA3` for low, red `#D3302F` for danger, and white with a dark rim for reactions. Version 7's orange was tried too, in `look/valley-old-signals.svg`, and nearly vanishes in ripe wheat.

## Performance

Version 7's engine takes 24 ms a step with 1,000 still rocks, and has 16.7 ms.

- **Neighbours only:** the map is a grid, and things are checked only against those nearby.
- **Resting:** a tree nobody has touched costs nothing.
- **Sleeping areas:** only areas near players run. When one wakes, it works out ripening and regrowth from the time passed, including what was left of any power's effect. Foes in it start fresh.
- **Nearby news only:** each player is sent what is around them.
- **Saved to a file,** kept apart from the game itself, so a server's database can replace it later.
- **Target:** 5,000 things and six players far apart, under 8 ms a step, checked by a test.

## Build order

Luke gave the go-ahead on 23 December 2026. Steps 2 to 6 have a first pass, built on the proposals above as working defaults he can still strike out. None of the ★ checks by Luke has happened yet except the picture.

Luke plays or looks at each step marked with a star before the next begins.

1. ★ One still picture of the valley, to settle the look. Done.
2. The new engine: grid, resting, sleeping, saving, and the performance test.
3. ★ The wood: trees, logs and all the powers, alone. If this isn't fun, stop and rethink.
4. ★ Crops, fish and rocks.
5. Danger: the ridge, foes, falling, and fetching what you dropped.
6. ★ Levels and the skill tree.
7. ★ Friends, then an evening's play together.

## How we'll know

- Luke, given a random power, finds something outside combat he wants to keep doing.
- Two players do the same job in visibly different ways.
- Computer players try every law in every activity. Each law is among the best three at something, and none is useless everywhere.
- Someone with a weak fighting power is glad to have it.
