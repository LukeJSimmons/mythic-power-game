# Handoff: version 12, step 4 of stamped materials (Workshops)

28 December 2026. A copy of version 11. **Nothing is committed or reviewed by Luke.** Port 4870. Tests: `./test.sh`. `index.html?level=40` tries a level without saving.

## Done

- **Stations.** Sawbench, loom, kiln and drying rack are in Make (beside a workbench) and can only be placed at home. The joining table already stands in the home village, also in old saves. It can't be picked up.
- **Working them.** Three of your hits work one load of up to 5, keeping mark and grade. A speed change on the station changes how many hits it takes; a size change changes the load.
- **Choosing goods.** "Use at stations" on a goods tile in the Bag (up to two). Without a choice, a station takes your biggest marked stack. The joining table only works with two chosen.
- **Joining.** One of each makes one, with two marks from different laws, at the lower grade. It fills a recipe slot for either mark, or both if you have enough. The exchange won't hand one out.
- **Wear.** Raft: 240 seconds of steering. Springboard: 40 of your launches. A fading word warns at three quarters. Picking one up keeps its wear.
- **Old saves.** Solo reads version 11's save once and writes `one-valley-12`. For friends, copy `saves/valley.json` across.

## Not checked

- No real playthrough. Stations are covered by tests; in the browser only the Bag at home was looked at.
- Not seen: station drawings up close, the words above a station, "Use at stations", wear messages, friends page, touch, gamepad.
- Laws other than speed and size bend a station but don't change its work.

## Claude's choices, not approved

- **Station costs:** sawbench 6 wood + 2 stone, loom 8 wood, kiln 10 stone, drying rack 6 wood.
- **Refined forms:** planks, cloth, brick, dried fish, dried food. No beams, rope, glass or metal. Nothing uses cloth yet.
- **Changed recipe slots:** raft asks airy *planks* (with clinging wood), springboard sturdy *brick* (with airy wood), trail meal swift *dried fish* (with clinging food).
- The numbers for hits, load and wear, the joining yield, the station descriptions and drawings, and the "Use at stations" button.
- Only raft and springboard wear out.
- Station upgrades and away refining are left out.
