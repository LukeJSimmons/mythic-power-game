# Handoff: version 10, step 2 of stamped materials (Inventory)

28 December 2026. A copy of version 9. **Partly built. Nothing is committed or reviewed by Luke.**

## Luke's decisions for step 2 (28 December)

- Grades: show nothing until step 3; leave room in the row.
- A separate Bag panel holds goods and crafted items, with sorting, a mark filter and "fits pinned recipe". Items are placed or eaten from it, and one key repeats the last item. The Make panel only makes and pins.
- World marks: a small mark badge on anything that would give a marked good, plus the word when you are close.

## Done

- `bag.js`: `bagList(pack, kit, { sort, mark, recipe })`, tested in `bag.test.js`. Sorts by material, mark or count.
- Server port 4850 and its own friend storage name.

- The Bag panel (`bag-panel.js`) on both pages: a Bag button and the B key. It sorts, filters by mark, and with a pinned recipe can show only what fits.
- Pin and Unpin beside Make. The pin is remembered in the browser.

- You place, eat and wear from the Bag ("Things I made", with Pick up). The Make panel only makes and pins. R uses your last item again.
- The Bag lists carried goods and stored ones ("At home").
- A thing that would give a marked good shows a diamond coloured by mark group, and the mark's name within 160 units.

Checked in the browser, alone, with goods and marks put in by script: opening the Bag, placing a fence from it, pinning and filtering. On the friends page, only that an empty Bag opened, before steps 2 to 4.

## Visual cleanup (Luke chose: slot grid, Bag and Make)

- Bag: picture tiles with counts and mark diamonds, icon sort and mark buttons, and a detail card with Place, Eat or Wear. Choosing a tile selects it; the card's button acts.
- Make: names and descriptions off the tiles, mark diamonds on costs, the goods strips removed, Trade folded away. Its group headings and the detail name are still text.
- World badges are larger with a dark edge.
- Looked at alone in the browser: the Bag, Place from the card, and the Make panel. Not looked at: Trade opened, the badges, narrow screens, friends page, gamepad, touch.

## After Luke's look at the grid

Too icon-based, filters confusing, home goods shown like carried ones. So: the Bag opens on a "Carrying" tab with "At home" as a second tab, every tile is labelled, and the sort and mark-filter buttons are gone ("Only what fits" stays when a recipe is pinned). This drops step 2's sorting and mark filtering from the screen; `bagList` still supports both. Looked at alone in the browser.

## One movable grid

At Luke's request, made things and materials share one grid. Tiles can be dragged to reorder (Shift and arrow keys do the same), and the order is remembered in the browser. A used-up item keeps its place. One drag was checked alone in the browser; not checked: after a reload, Shift and arrows, touch, gamepad. While dragging, the tile follows the pointer and the others shift to show a dashed landing spot; releasing outside the grid cancels. Claude's choices: moving reorders rather than leaving gaps, and a swipe starting on a tile drags it instead of scrolling.

## Not done or not checked

- R after its last fix, eating from the Bag, and Pick up from the Bag.
- The badges are small and easy to miss under the game's existing change rings. The mark's name was not looked at on screen.
- Gamepad, touch (no repeat button there), a phone, and a friend with goods.
- A real playthrough. Polish was light: the Bag uses the crafting panel's card style, with no grouping or larger icons.

## Claude's choices, not approved

- Stored goods show in the Bag even away from home.
- Badge colours, shape and the 160-unit naming distance. Worn looks moved to the Bag too.
- Filtering hides "Things I made".
- The key is B, and only one recipe can be pinned.
- Sort by material puts plain goods first; sort by mark puts them last.

Tests: `./test.sh`. Version 9's handoff covers what was inherited.

## Centred Bag

The Bag is now a centred window that fits its contents, with a 6-wide grid of at least 24 slots. Empty slots are only for looks: items cannot be dropped on them and nothing is capped at 24. Make is still a left panel. Looked at once in a desktop browser.

Luke tried Make centred and asked for the left panel back.

## Place from Make, and eating

Luke found going from Make to the Bag to place things cumbersome, so Place, Eat and Wear are beside Make again (this changes their earlier "used from the inventory, not the crafting panel"; IDEAS.md still says the old rule). "Eating does nothing" was the "I'm not hurt" refusal hidden behind the Bag; the card now shows it. Checked alone in the browser.

## Fading popups

Refusals, reasons something can't be made and "made" messages now show as a popup just above the button pressed, which fades after about 2 seconds. The panels no longer add text for them, so the standing hint about what is missing is gone: it shows when you press Make. Checked alone in the browser.

## One mark name at a time

Luke chose: only the marked thing you aim at (the cursor) shows its name; everything else shows just the badge. The older floating change words are left off trees, logs, crops, fish and boulders. This replaces the name-within-160 rule. Light and bouncy share a badge colour, so afar they look alike. Seen once in a desktop browser; touch and gamepad aim not checked.
