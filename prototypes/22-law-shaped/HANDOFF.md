# Handoff: law-shaped items

31 December 2026. Version 22, a copy of version 20. Committed as `7894b72` on `version-7`, not pushed. Luke has tried it and asked for fixes, but has not reported a full playthrough. Port 4970. Tests: `./test.sh` (333 pass).

## Where to start

- Next in `../../BUILD-PLAN.md` is stage 4 (upgrades for campfire, trap and raft). It is not approved or started; talk it through with Luke first.
- Waiting on Luke: notes from playing the ladder.
- Open gaps: the relic table has no recipes, nothing uses dried food, anvil and glassworks refine nothing, levels 10, 30, 60 and 90 unlock nothing.
- There is no rm-vault board in this repo (`rm-vault init` would make one).

## Since stage 3 (asked for by Luke)

- Every good has a description; Bag and Make both show descriptions.
- Background music removed; sound effects stay.
- Storage is manual (below).
- Fixed: Pick up button behind Trade and Bag, journal alerts behind the mini map, grey lump when refining.

## What changed

Stages 1 to 3 of `../../BUILD-PLAN.md`.

- **Goods are plain.** No marks, grades, badges, joining table or exchange. Hits still bend trees, fish and rocks. Recipes keep their counts. Trade has Swap and Board, for goods and made food or placeables. `goods.js` replaces `marks.js`.
- **Campfire, fish trap and raft carry their maker's law** (`items.js`). Make offers both ends of your law. They pass it to anything near, you included; a dashed ring and the law's word show the reach. Items ignore bends and don't change each other.
- **Hits** bend a placed item for a while, then its own law returns.
- **Friends** may use your items (ride, warm, fish). Only you move or pick them up.
- **Old saves:** marked goods become plain ones with counts summed, the joining table goes, and existing items have no law. The solo page reads version 22, then 20, 19, 18 or 9/10. For friends, copy the old `saves/valley.json` into `saves/`.

An item with a law is kept in the bag as `raft@weight:high:0` (kind, law, end, maker). A placed one stores `make` and `holder`.

## Stage 3: workshop ladder (built 31 December 2026, unreviewed)

Approved by Luke: the `ITEMS.md` ladder as one line, the workbench known from the start, and food still cooked at a campfire.

- **Recipes need their workshop near**, refined goods included. Refining is a recipe (batches of 5) at the sawbench, drying rack, loom or kiln. Striking to refine, station loads and fittings are gone.
- **Building a workshop, or standing near one, reveals its recipes** (`workshops.js`). Touching a region's material reveals the workshop it builds. Wrecks and `pages.js` are gone.
- **New workshops:** anvil, glassworks, relic table.
- **Anyone may craft at anyone's workshop.** Only the owner moves it. Workshops take no law.
- **Old saves:** known recipes stay known and reveal their workshop; fittings go back to the owner's storage.

## How to play

- Solo: open `index.html`, or run `play.command`.
- With friends: `share.command`, or `node server.js` and open the address it prints.

## Checked

- Friends page, two players in a browser (actions mostly sent from the console): Store, Store all, Take out, crafting at a friend's workbench, a friend picking up a campfire's law, pick-up refused, ownership in the save.

- All tests, including the full loop with `weight-tide` and `solidity-spread`, two powers making different rafts, and reload keeping them.
- Browser, solo page: rings and words on placed items, choosing an end in Make, the item's name in the Bag, the Trade tabs. Items were seeded from the console, except one raft made through Make.
- Step cost on this Mac with items all near the player: none 0.36 ms, 10 items 0.59, 40 items 1.7, 100 items 2.3 (of a 16.7 ms frame).

## Not checked

- Stage 3 in the browser: only the solo page, with workshops and goods seeded from the console: the Make list, the new drawings and one planks craft. The grey lump above the workshop after refining is fixed (drawing checked on its own).
- No human playthrough. Whether any law on any item is fun, too strong or a nuisance.
- On the friends page: raft riding, fish trap, swap chest and board, cooking, and the Make buttons by hand. Touch, gamepad, narrow screens, sound.
- Placing and riding by hand in the browser. Swapping a law item through the Trade window by hand (tested in code only).
- The loop test with powers other than the two default ones. Its bot now waits longer for a storm at the stuck vane.

## Claude's choices, not approved

- The high end is preselected in Make.
- A hit wins over the item's law until the hit's change wears off.
- A raft made ghostly by its own law still carries you. A ghostly trap catches nothing, and a ghostly campfire ring makes you ghostly.
- An item's own law can keep it ghostly; other ghostly things near it still blink back to solid as usual.
- Changes from items show no floating word, only the ring, label and the usual arrows.
- Item reaches and strength come from the test room (campfire 100, trap 75, raft 8; one step, at most two when stacked).
- Items only work while a player is within 900.
- Asking for a plain "raft" in a swap takes any raft; asking for one with a law takes only that one. Swapped items land in the bag.
- Recipes that asked two marks of one material now ask the combined count of that material.
- Relics build the relic table, which has no recipes yet (its only ladder entry is an upgrade). Hides are still only used by the cloud hoist.
- Level-up messages no longer mention grades; marked ore is gone as a level reward, so levels 10, 30, 60 and 90 unlock nothing. The ladder has no level gates, so this is unchanged.
- The drifting fish trap goes back to the bag only for its owner.
- Workshop costs: workbench 6 wood; sawbench and drying rack unchanged; loom 8 wood, 6 reeds; kiln 10 stone, 6 cloud wool; anvil 10 stone, 4 sky iron; glassworks 10 stone, 4 glow shards; relic table 8 wood, 3 relics.
- Springboard costs 5 wood and 5 cloth, not brick, since the kiln now comes after it.
- Planks, cloth and brick cost 5 wood, 5 wood and 5 stone. Cloth is still woven from wood.
- Which recipe is where: raft at the sawbench, trail meal at the rack, springboard at the loom, ridge boots at the kiln, seam lantern at the anvil, ward post at the glassworks, the rest at the workbench. So campfire and fence now need a workbench near.
- Anvil and glassworks refine nothing (no iron or glass goods). Nothing uses dried food.
- Wood reveals both the sawbench and the rack. Receiving a made item still teaches its recipe.
- Spring stone and wind vane still work stations. A channel now triggers when you make a refined good at one end.
- Removed the Bag's "Use at stations" switch, the greyed glimpsed recipes and the wreck hints.
- Cloud wool and glow shard icons are a shade darker, so they show on white cost chips.

## Not built

Upgrade paths, catching foes, combining items (stages 4 onward).

## Storage (31 December 2026, asked for by Luke)

Carried goods stay carried at home until stored from the Bag (Store, Store all), and Take out under At home brings a stored item back. A cart pushed home and trades made away from home still put goods straight into storage.
