# Handoff: version 15, step 7 of stamped materials (Stillwater)

28 December 2026. A copy of version 14. **Nothing is committed or reviewed by Luke.** Port 4900. Tests: `./test.sh` (307 pass).

## Done

- **The lake**, south of the valley where the river ends, with an island and a smoke column seen from the shore. Deep water needs a raft; the shallows can be waded.
- **Currents** circle the island and carry rafts and loose things, also while nobody is near. A raft left in the shallows stays.
- **Never stuck:** anyone on deep water without a raft is carried back to the home shore, including when the raft wears out.
- **Reeds** (island shallows) and **pearls** (shells adrift in deep water): plain goods, no marks.
- **Rewards:** first landing gives the title "Lake-crosser" (shown on the map by your name), a journal entry and the Ferry, which runs both ways if you stand still on its landing.
- **Loom:** choose reeds under "Use at stations" and strike it; 10 reeds, then it weaves more each time. Picking the loom up returns them.
- **Springboard** now asks grade 2, as the plan's table says.
- **Further regions:** one entry each in `OUTLANDS` (`regions.js`); ground is still drawn in `map.js`, `draw-ground.js` and `guide.js`. The map itself grew south; a region in another direction needs room made.
- An older save of this version gains the reeds and shells. The server and friend names are new, so version 14's browser save is read as the older one.

## Not checked

- No real playthrough: rafting across was tested only in code. In the browser: shore, island, smoke, landing title, map and journal.
- The ferry ride, loom threading, friends page, two players, touch, gamepad and narrow screens in the browser.

## Claude's choices, not approved

- Distance: about 11 seconds' walk to the shore plus the crossing, short of the plan's "about a minute".
- The swim-back rule, and its words "The current is too strong to swim".
- The title's name, the Ferry as the shortcut, and where its landings are.
- Loom upgrade: 10 reeds, 1.6 times the load.
- Nothing but a raft can be placed on deep water.
- The map's shape changed from 3:2 to 10:9 to fit the lake.

## For Luke

Pearls have no use until step 8 (the home gifts). The Spring stone gift is also step 8.
