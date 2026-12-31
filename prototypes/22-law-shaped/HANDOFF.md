# Handoff: law-shaped items

31 December 2026. Version 22, a copy of version 20. All six stages are committed on `version-7`, not pushed. Luke has tried parts of it and asked for fixes, but has not reported a full playthrough. Port 4970. Tests: `./test.sh` (417 pass).

## Where to start

- All six stages of `../../BUILD-PLAN.md` are built. Stages 4 to 6 are unreviewed.
- Next: Luke plays with two people (see "Not tried" at the end).
- Waiting on Luke: notes from playing the ladder.
- Open gaps: nothing uses dried food, anvil and glassworks refine nothing, levels 10, 30, 60 and 90 unlock nothing.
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

## Storage (31 December 2026, asked for by Luke)

Carried goods stay carried at home until stored from the Bag (Store, Store all), and Take out under At home brings a stored item back. A cart pushed home and trades made away from home still put goods straight into storage.

## Stage 4: upgrade paths and third tiers (built 31 December 2026, unreviewed)

Code: `upgrades.js` and `upgrades.test.js`, plus small edits elsewhere. Each upgrade is an item of its own, so the path is fixed once made. Make uses up the item below and keeps its law, end and maker. With two or more candidates, Make shows "Build on" buttons.

| Item | What it does | How to trigger it |
|---|---|---|
| Beacon, Great beacon | Very wide law ring; Great beacon's law stays on players after they leave | Place it |
| Forge, Crucible | Small ring, double strength on others; Crucible jolts what is in the ring | Place it |
| Net, Trawl | Towed trap with a wide mouth | Place on water, walk into it (owner); hit it to let go |
| Weir, Great weir | Two arms turn things aside and draw them into the mouth | Arms open toward where you aim on placing; owner hits a Great weir to swing the nearer arm to where they stand |
| Barge, Ferry | Carries friends, loose things, logs and goods | Ride it; owner hits it from off deck to collect. Ferry: anyone stands still 2 s at a water's edge |
| Skiff, Racer | Fast, with a wake that holds its law | Ride it; cross a Racer wake at an angle to jump |

All traps, the basic fish trap included, now catch small foes (who struggle free) and loose logs and goods. Touching a trap empties it.

### Claude's choices, not approved

- **Costs** (plus the item below): Beacon 8 brick, 6 cloud wool. Forge 12 brick, 3 cloud wool. Great beacon 10 brick, 6 glow shard. Crucible 10 brick, 8 glow shard. Net 5 cloth, 8 reeds. Trawl 10 cloth, 4 sky iron. Weir 6 planks, 8 reeds. Great weir 12 planks, 4 sky iron. Barge 10 planks, 5 cloth. Ferry 10 planks, 6 sky iron. Skiff 8 cloth, 6 reeds. Racer 10 cloth, 6 sky iron.
- **Law reach:** Beacon 230, Great beacon 340, Forge 60, Crucible 75, Net 75, Trawl 120, Weir 75, Great weir 100, boats 8. "Double" still stops at the usual limit of 2.
- **Great beacon:** the law lasts 20 s after leaving, on players only.
- **Crucible:** a jolt every 4 s, no damage. It moves friends too.
- **Traps:** foes held 7 s, then immune 4 s. One foe for trap, net and weir; 3 for trawl; 4 for great weir.
- **Boats:** speed against the raft: barge 0.8, ferry 0.9, skiff 1.45, racer 1.6. Cargo 48 (barge), 72 (ferry). Uses before wearing out: barge 360, ferry 480, skiff 240, racer 360.
- **Wakes:** skiff 3 s, racer 14 s.
- **Ferry call:** the nearest ferry with nobody aboard answers, your own first, whoever owns it.
- **Net and trawl:** only the owner can tow one.

### Simplifications

- A called ferry travels in a straight line, over land if need be.
- A ferry's cargo is not sent home by itself; the owner hits it or picks it up.
- Spring stones still only come to the basic fish trap.
- A wake's law lasts only while something is near the wake, and wakes are not saved.
- Made items stay in the bag; home storage still holds goods only, as before.

### Checked

- 348 tests pass, 15 of them for stage 4.
- In a browser: the twelve new drawings on land, and Make with a Beacon and its "Build on" buttons. No console errors.
- Step cost by upgrades near one player: none 0.37 ms, 12: 0.85, 40: 1.77, 100: 4.05. With 100 far away: 0.33. 100 is dearer than stage 3's 2.3 ms for 100 items.

### Not checked

- Playing any of it: towing, riding the new boats, the ferry arriving, wake jumps, weirs in a river.
- The friends page in a browser. Mirroring and the server action are tested in code only.
- How the drawings look on water, or in motion.
- Balance of costs and numbers.

## Stage 5: building (built 31 December 2026, unreviewed)

First group of stage 5 only. Keys, Handy, Food and Looks are not started. Code: `building.js` (kinds and behaviour) and `building.test.js`. To add more upgrades, call `upgradeRegister` with a table, add the `THINGS` entries, and add a drawing to `DRAW_MADE`. Per-step work that isn't per item goes in `UPGRADE_STEPS`; a law that falls in a shape other than a ring goes in `ITEM_COVERS`.

Fence, plank bridge and lantern now take the maker's law. Ones already placed or in the bag have none.

| Item | What it does | How to trigger it |
|---|---|---|
| Palisade | Longer, taller piece; nothing hops over it | Place it |
| Rampart | A wall I walk along the top of | Walk into it for 0.4 s; step off the side to drop |
| Gate | Players pass, other things don't | Place it |
| Sluice | One sort passes: friends, goods, foes or water | Owner hits it to change |
| Causeway | Wide deck; pushed carts go faster | Place on water |
| Span | Bridge over a cliff or water | Place on a cliff or water |
| Drawbridge | Lifts and drops | Anyone hits it while not standing on it |
| Turning bridge | Turns a quarter and flings what is aboard | Anyone hits it while not standing on it |
| Lighthouse, Star | Edge-of-screen sign and map mark come before nearer lanterns; Star lights wide | Place it |
| Hand lantern | Ring of law around whoever carries it | Bag: Carry / Stow. Can also be placed |
| Spotlight | Narrow far beam | Bag: Carry, beam follows aim. Placed: owner hits it to point it away from where they stand |

### Claude's choices, not approved

- **Costs** (plus the item below): Palisade 8 planks, 4 reeds. Rampart 6 planks, 3 sky iron. Gate 4 cloth, 6 reeds. Sluice 4 planks, 4 sky iron. Causeway 10 planks, 3 sky iron. Span 12 planks, 3 relics. Drawbridge 8 planks, 4 sky iron. Turning bridge 10 planks, 3 hides. Lighthouse 8 brick, 4 cloud wool. Star 8 brick, 6 glow shard. Hand lantern 3 brick, 5 cloud wool. Spotlight 4 brick, 5 glow shard.
- **Law reach:** fences 8 (touching), bridges only what is on the deck, lantern 100, lighthouse 130, star 300, hand lantern 90, spotlight 420 long and about 20 degrees wide.
- The carried light reaches its carrier too. Only one is carried at a time, and it stays carried through saving.
- Anyone can climb a rampart, friend or owner. Arrows can still hit someone on top.
- A sluice's owner always passes. It can be set down on water as well as land. "Water" means fish, shells and boats.
- A raised drawbridge stops being footing; it does not wall anything off.
- Turning bridge: 3 s between swings.
- Carts on a causeway roll 1.3 times as fast.
- The relic table now has recipes (Span, Turning bridge).

### Simplifications

- Plank bridges already carried carts, so the Causeway's "takes carts" is only the speed and the width.
- A palisade is a bigger circle, like the fence, not a true long wall.
- A Lighthouse is "seen across the map" only as the sign and map mark base lanterns already had, moved to the front and drawn larger.
- A Span can be laid over any cliff wall, so it can get round a region's key (the Hollows' walls included).
- Bridges are struck by any hit that reaches their deck, so fighting beside one can lift or swing it.

### Checked

- 362 tests pass, 14 of them new. One stage 4-era test used a fence as its item with no law; it now uses a windbreak.
- In a browser: the sixteen drawings (the raised drawbridge included) on a blank canvas, and the carried light and beam drawing functions run without error against a stand-in canvas (not looked at).

### Not checked

- Playing any of it, the Bag's Carry button, Make and placing by hand, and how the drawings look in the world.
- The friends page in a browser. Client-side prediction on a rampart or span may rubber-band.
- Step cost with many of these near a player.

## Stage 5: keys (built 31 December 2026, unreviewed)

Second group of stage 5. Handy, Food and Looks are not started. Code: `keys.js` and `keys.test.js`.

Springboard, ridge boots, seam lantern and ward post now take the maker's law. Ones already in the bag or placed have none. Ridge boots and seam lantern of every kind still open their region.

| Item | What it does | How to trigger it |
|---|---|---|
| Catapult | Flings goods, rocks and foes; still hops you up | Faces where you aim on placing; owner hits it to point it away from where they stand. Push or drop things onto it |
| Great catapult | Throws anything, players included, very far | Walk onto it |
| Spring pad | Two pads hop you between them; a lone one is a springboard | Walk onto one |
| Spring road | Passes you to the next pad the way you're heading, then you walk fast | Walk onto one and hold a direction |
| Anchor, Mountain boots | Wind and blows don't shove you (Mountain: nor friends close by) | Carry them |
| Wind, Sky boots | A gust carries you fast (Sky: you also drift down from height) | Walk with the gust |
| Flare, Flare bundle | Throw one or three lights that stay 30 s | Bag: Throw. Goes the way you face |
| Hooded, Fed lantern | Smaller, quiet on sleepers, burns longer (Fed: things that take your law add time) | Carry it |
| Bastion | Keeps foes far off, burns long | Place it |
| Keep | Two of them wall foes off the ground between | Place two |
| Snare, Echo post | Holds a foe (Echo: harm and law on it reach foes in the ring) | Place it |

With several boots or lanterns in the bag, the one made or chosen last is in use (Bag: Use).

### Claude's choices, not approved

- **Costs** (plus the item below): Catapult 8 brick, 4 cloud wool. Great catapult 10 brick, 6 glow shard. Spring pad 6 brick, 6 cloud wool. Spring road 8 brick, 6 glow shard. Anchor boots 6 brick, 4 sky iron. Mountain boots 8 brick, 3 hides. Wind boots 6 cloth, 4 sky iron. Sky boots 8 cloth, 3 relics. Flare 4 brick, 4 glow shard. Flare bundle 6 cloth, 3 relics. Hooded lantern 6 cloth, 4 glow shard. Fed lantern 6 brick, 3 hides. Bastion 10 planks, 2 hides. Keep 10 brick, 3 relics. Snare post 8 cloth, 2 hides. Echo post 8 cloth, 3 relics.
- **Wear:** catapults 60 throws, spring pad 80 hops, spring road 160. Anchor and wind boots 240 s, mountain and sky 360. Flare 240, bundle 360, hooded and fed 480. Bastion and keep 600, snare and echo 300.
- **Law:** boots give it to you and what you touch, lanterns in a ring of 90 (hooded and fed 30), everywhere and not only in their region. Springboards, catapults and pads lend it for 4 s to what they launch. Ward posts give it to foes only, in their ring.
- **Distances:** catapult 520, great catapult 1500. Pads pair, and road pads chain, within 600. Bastion keeps foes 380 off; keeps 240, walled up to 600 apart.
- **Stranded** means landing on Gale Ridge without boots or in the Hollows without a lantern. You get 20 s there, unmoved by wind or dark, then go to the start point. Water, cliffs and the lake island have their own way back.
- A lone pad or road pad acts as a springboard. Spring road: 1.6 times walking speed for 2.5 s after a hop.
- Flare: 30 s of burn per throw, 4 s between throws.
- Fed lantern: 6 s per thing, only in the Hollows, once until you leave.
- Snare holds one foe for 7 s, never a giant.
- Only the owner aims a catapult.

### Simplifications

- Anchor boots stop wind, powers' shoves and pull fields, not being bumped by a rolling boulder or struck by a fall.
- A flight follows a set arc and passes over cliffs and buildings.
- Echo passes on harm and law changes, not shoves.
- A keep's wall stops foes only.
- `foes.js` checks for the upgraded boots only when `keys.js` is loaded (its own test loads it alone).
- One older test now lays made things eight to a row, so they all stay near the player.

### Checked

- 375 tests pass, 13 of them new.
- Friends page in a browser, one player: the twenty key pictures, no console errors.

### Not checked

- Playing any of it: flights, hops, chains, gliding, the Bag's Use and Throw buttons, the keep wall and lit flares in the Hollows.
- Two players in a browser. Flights may rubber-band on a friend's screen.
- Balance, and step cost with many of these near a player.

## Make screen

- Icon rail on the left: all, then each known workshop. Three filters top right: craftable now, workshop nearby, pinned. They combine.
- One section per workshop, headed by the workshop's own tile (selecting it shows how to build it). A family with upgrades is one row under its base item's workshop, so a workshop's own view doesn't list upgrades made at it from another workshop's family.
- Tiles carry no words: green is craftable, faded is short of materials or the old item, dashed is no workshop close, a tick is already mine, a pin is pinned. Names and costs are in the detail panel.
- A filtered row dims the tiles that don't match and hides only when none do. Unknown recipes are left out as before.
- Grouping and filtering are in `workshops.js` (`recipeShelves`, `recipeSieve`), tested by `shelves.test.js`. A new family or recipe needs only its `from` or its `WORKSHOPS` entry. No new script file, so a running server picks the change up on reload.
- There's one pin, so the pinned filter shows at most one tile. The game has no dark mode.
- Checked in a browser at desktop and 375px with every recipe and materials faked on the client. Not checked: a real gamepad, touch, and making something through the new screen.

## Plain items (decided by Luke)

Make offers plain, or either end of your law; plain is the default. Upgrades need an item made with a law, so plain items (old lawless ones included) cannot be upgraded.

## Stage 5: handy, food, looks

`handy.js`, `food.js` and `looks.js`, each with tests, loaded after `keys.js`. Every row of the Handy, Food and Looks tables in `ITEMS.md` has both paths and both tiers, and the fifteen bases now take a law.

- Handy: wagon and train hold 72, barrow and runner 16 and move faster. The runner is pushed up to speed, then ridden. Rain and storm posts water widely (the storm post also shoves). Hose and water cannon are aimed jets. The wall is wider, the hall is a ring with one door. Sails drive me with a gust on the ridge, or speed a raft or cart. Herder and shepherds walk where hit. Decoy and effigy draw foes and can be broken.
- Food: lawed food gives its law for 30s (feast 3 minutes, rich and hearty stew 15s at double). Shared dishes hand a serving to each friend beside the eater. Bait, chum, scent and banquet are thrown or dropped.
- Looks: cosmetic only. A law changes how the piece moves (`lookMotion`). Owned looks live in `hero.looks`, with laws in `hero.looks.laws`; `craftStock` lets them be upgraded. A plain look can be made again once with a law.

### Not approved by Luke

All numbers, costs and descriptions; which workshop each tier uses within the ladder; how runner, hall, sails, herding, sharing, fish fry, crumbs and the look behaviours work.

### Checked

- 404 tests pass.
- New things and looks painted onto a canvas in a browser with no errors.

### Not checked

- Playing any of it, the Make screen and Bag with the new recipes, two players, balance, step cost.
- What was eaten (law, hearty, crumbs, cover) is lost on leaving or reload.

## Grabbing carts and boats (asked for by Luke)

G (pad: down, or the button) grabs or lets go. What is held has no motion of its own: a cart sits in front of you, a boat or Runner carries you at its middle. Boats cannot be taken ashore; let go to step off. Walking on an unheld boat does not move it. The Runner is pushed ahead for 0.6s (1.35x), then you hop in (1.7x); standing still for 0.25s puts you out. It does not coast (asked for by Luke).

Riding looks (chosen by Luke from a mockup): tucked in for the Runner, standing at the stern for boats. `madeRides` in draw-made.js draws the rider and whatever is in front of them.

Bag (layout chosen by Luke): grouped into Resources, Gear, Placeable and Food, with a Make-style icon rail to show one kind. Drag to reorder works within a group.

## Stage 6: combining (Luke's design, 31 December 2026)

A friend's copy of the same item goes into your upgrade recipe (they give it through the swap chest). The result keeps their law and takes yours (low, high, or "as is" for theirs alone). Two laws at most, from two people; matching laws stack, opposites are refused. An item that already holds two laws keeps both when upgraded, and shows no law buttons. Make picks the base from a one-slot dropdown.

Code: `itemLaws` and `itemJoin` in `items.js`, `combine.test.js`. A make is now `law:end:maker+law:end:maker`. Looks and food still use the first law only.

Not tried: two players, combined items on the water, how two ring labels read together.

## Interface changes after stage 6 (asked for by Luke)

- **Pick-ups:** F picks up whichever is nearer, a made thing or a gift. The card in the Bag only acts on the selected item. **Store all** sits above the grid at home.
- **Make:** "Make another" and Place show only for the exact variant you already hold.
- **Stacking:** each kind of item is one Bag tile however many laws it comes in (`bagStack`). The card picks the law from a floating grid, the same one Make uses.
- **Law look:** one colour and one still picture per law, shared by both ends (`ITEM_ICONS` in `items.js`, colours in `craft-panel.css`). Luke chose no animation. Plain has no picture. A two-law item takes the first law's colour and shows both.
- **Fixed Bag size:** the Bag and its item card keep one size; only the items scroll. Dragging reorders kinds, not variants.

### Not tried

- Two players: a friend giving an item through the swap chest and it being used in an upgrade.
- A two-law item on screen: its tile, and the hidden law buttons (tests only). The low and high buttons on Make with their new pictures.
- Two-law items in the world, including on water, and how two ring labels read together.
- Phone and short screens: the fixed-height Bag, the law grid. Drag to reorder since stacking.
- `saves/showcase.json` holds friends' item variants added by hand for trying this out.
