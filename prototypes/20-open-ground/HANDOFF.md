# Handoff: open ground

29 December 2026. Version 20, a copy of version 19. **Nothing from step 3 on is committed or reviewed by Luke.** Port 4950. Tests: `./test.sh` (363 pass, about 2 minutes).

## This version

Luke: the "1 of 3" popup didn't show the material becoming something, and a plot off the map felt out of place.

- **Refining is shown on the station.** Each blow shakes it, throws chips and makes a sound. The log gets shorter as planks stack; stones turn to bricks in a glowing kiln; cloth grows on the loom; food shrivels on the rack; two pieces slide together on the joiner. Three notches (solid or hollow) and the product's name sit underneath, and the finished load flies out.
- **No plots and no gate.** Stations, the bench and gifts go anywhere that isn't water, a wall, a house or an arrival spot. The joining table stays in town, shared. The hoist stays on cliffs.
- **Ownership.** Your bench, stations, spring stone, hoist, vane, glowstone and young one can't be used, picked up, moved or changed by anyone else, including while you're away. The code is `bars` in `valley.js`.
- **Old saves.** Plot contents move to open ground near home, keeping their layout where it fits and becoming that player's (`comeHome` in `gifts.js`).

## Trade window

Luke: the fold-out in Make was "super gross" and in the wrong place; chose "A Trade button beside Bag, openable anywhere, in its own window".

- Trade button beside Bag, key `T`, LB/RB on a pad. Tabs: Exchange, Swap, Board (`trade-panel.js`).
- It works anywhere. Away from home it spends only what's carried; what you get still goes to home storage. Rates and grade caps are unchanged.
- In a pinned recipe, tapping a slot whose mark your law can't make opens Exchange looking for it.
- Checked in the browser (solo page, desktop and phone width). Not checked: friends page, gamepad.

## How to play

- Solo: open `index.html`, or run `play.command`. `?level=30` or `?power=<id>` tries something out and saves nothing.
- With friends: `share.command`, or `node server.js` and open `friends.html`. Add `?player=b` for a second player in the same browser.
- The loop: gather goods your law has marked, read recipe pages at wrecks, refine at stations, make a key, cross to the next region, gather there and earn its gift. For marks you can't make, use Trade.
- Keys: raft (Stillwater), springboard (High Shelf), ridge boots (Gale Ridge), seam lantern (the Hollows), ward post (Deep Wild, which is open but dangerous).
- Old saves: the solo page reads version 20, 19, 18, 17 or 9/10, in that order. Saves from versions 11 to 16 are not picked up. For friends, copy the old `saves/valley.json` into `saves/`.

## Done

- 3 Levels to 100, a skill point each, grades 1 to 5.
- 4 Workshops: sawbench, loom, kiln, drying rack.
- 5 Recipe discovery at wrecks.
- 6 Trading: exchange, swap chest, town board.
- 7 to 9 Five regions, their keys and gifts.

## Played through this round

- `loop.test.js` plays the whole loop from an empty pack on the real engine: all keys, regions and gifts, then save and load. It passed with 10 powers (two run by default; set `LOOP_POWERS` for others, one at a time). The script starts at level 60, skips long walks, removes wandering foes and refills health, so it says nothing about difficulty or pace.
- `trade.test.js`: two players swap with one away, then reload. A version 10 save (`v10-save.json`, made with version 10's engine) loads and plays on.
- Browser, two tabs: joining, swap chest, town board, and Trade on a narrow screen. No console errors.

## Fixed this round (each with a test)

- A floating (light) hero couldn't use the springboard or count as arriving on the High Shelf.
- The cloud hoist went into storage at home and could never be set up.
- The hoist bale could stop on the cliff face and not come down.
- A ghostly station ignored hits without saying why.
- A version 10 browser save wasn't picked up.

## Luke's change, 29 December

Felled logs slid too far, so their grip is doubled (45 to 90, this version only). The test bot for dashing or hitting a log home now stays behind the log when hitting: the old one overran the shorter slide and knocked it backwards.

Still too slippy, so: grip is now 160, hits and shoves can't push a log past speed 150 (so they no longer stack), and a log's health is doubled to 160 so it can still be hit home without breaking. The health change is Claude's choice.

## Not checked

- No human playthrough. Balance is untested: den fight, levelling rate, gathering time.
- Touch, gamepad, and Make and Bag for the late recipes in a browser.
- Building and gifts by hand in the browser (only scripted). Refining was checked on the friends page with seeded stations: sawbench and kiln struck to a finish, the others seen part-way. Sound not heard.
- Two players in two browser tabs for ownership (covered by tests only).
- Gift upgrades and the fourth and fifth skills are not built.

## Known problems (design, left alone)

- Some powers rarely mark fish or crops with plain hits. Grip and sharpness usually need a dash between hits. Weight-steal's hoard and deliver bends never marked a fish in probing, so alone they can't make trail meal (not a key).
- Some powers can't make both marks a recipe wants and lean on the exchange at 10 to 1 (40 to 1 a grade up).
- A heavy hero may not clear the springboard; a tide power has to wait for its light phase.
- A law that turns a station ghostly (solidity, place) stalls it until a dash or time clears it.
- Stored goods only work at home, so a station out in the world uses only what I carry. Also, cloud wool for renewing the hoist must be carried straight from the shelf.

## Claude's choices, not approved

**Levels (11):** grade thresholds at push 0.8, 0.95, 1.1, 1.3, set by the maker of the change. Level n takes 5 + 1.11 × (n − 1) minutes at 150 growth a minute (a guess). Skills cost 1, 3, 7; all current ones are bought by level 59. Together costs 3. Yield +25% at 100. Damage ×1 to ×1.6 and law strength 0.8 to 1.4 over 100 levels. Marked ore depends on who broke the boulder. No level 100 title.

**Workshops (12):** station costs (sawbench 6 wood 2 stone, loom 8 wood, kiln 10 stone, rack 6 wood). Refined forms are planks, cloth, brick, dried fish and food; no beams, rope, glass or metal, and nothing uses cloth. Key costs: raft airy planks and clinging wood; springboard sturdy brick and airy wood; trail meal swift dried fish and clinging food. Hit, load and wear numbers, joining yield, wording and drawings, "Use at stations". No upgrades or refining while away.

**Discovery (13):** wreck places, looks and words; no starting recipes; glimpse range 600, read range 110; pages live in Make, not the journal.

**Trading (14):** 10 for 1, ×4 per grade above; the cap also stops like-for-like above it. "Enough players" is more than 8 ever joined. The board is in Trade, home only, 5 posts each and 40 in all, and only informs.

**Stillwater (15):** about an 11 second walk plus the crossing (under the planned minute). Swim-back rule; "Lake-crosser"; ferry shortcut; loom reed upgrade; only raft and fish trap go on deep water; map 10:9.

**Gifts (16):** fish trap catch and its clue; spring stone numbers (8 s, reach 350, 10 loads, 3 pearls); 400 built things across the valley.

**Sky and ridge (17):** boots work just by being carried; recipe slots take mark groups; the hoist hangs on cliffs; wind vane pried in 3 gust hits; new springboard wreck spot; titles, rope lift, beacon; hoist 12 lifts and 5 wool, boots 240 s, vane 1 load per 30 s away up to 12, fitting costs.

**Hollows and Wild (18):** slot groups airy ore, clinging food, swift ore, sturdy wood; glowstone speeds a garden (no day or night) and the night attack is a dimmed screen; the young one eats raw hides and food; a ward post within 450 stops the den attack; only danger holds the Wild; lantern, ward, garden and young one numbers; exchange sells up to grade 4; all places and words.

**This round (19):** the solo save is `one-valley-19`, falling back to 18, 17 and version 9/10's; the ghostly station says "Ghostly, so my hit passes through".

**Open ground (20):** campfire, raft, cart and the other made things stay shared; anything with no owner (from older saves) is usable by all; a refusal reads "That's someone else's ..."; you can't build a channel from another player's stations. The vane works loads saved up while its owner was more than 900 away, once they're back within it. A glowstone only clears the crops it sowed, so wild ones are safe. All the refining drawings, sounds and timings; a station being worked is drawn 1.4 times bigger; the progress notches replace the count for good. The solo save is `one-valley-20`, falling back to 19.
