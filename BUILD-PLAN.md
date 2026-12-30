# Build plan: law-shaped items replace marks

Written by Claude on 30 December 2026. **Not approved; nothing built.** Design: `IDEAS.md` and `ITEMS.md`.

The new version is `prototypes/22-law-shaped`, a copy of version 20. Version 20 stays as it is. The test room (21) supplies the ring and pond rules.

Each stage ends playable, with tests passing, for Luke to try before the next.

| Stage | What happens | Mainly touches | Done when |
|---|---|---|---|
| 1. Take marks out | Goods are plain. No grades, mark badges or joining table. Recipes ask plain materials. Old saves turn marked goods into plain ones. | `marks.js`, `stations.js`, `trade.js`, `trade-panel.js`, `crafts.js`, `bag*.js`, `valley.js` | The full-loop test passes with plain goods |
| 2. Items keep a law | Campfire, fish trap and raft record their maker's law, chosen high or low when made, and pass it to what they touch. | `bag.js`, `things.js`, `crafts.js`, `valley.js`, saving | Two powers make visibly different rafts, and a reload keeps them |
| 3. Workshop ladder | The recipes and unlock order in `ITEMS.md`; anvil, glassworks and relic table added. Recipes need you near their workshop. Striking to refine, loads and fittings are removed; refining becomes a recipe. Building a workshop reveals its recipes; wreck recipe pages (`pages.js`) are removed. First touching a region's material reveals its workshop. | `crafts.js`, `stations.js`, `regions.js`, `pages.js` | All six areas open in order from an empty pack |
| 4. First upgrades | Both paths and third tiers for campfire, fish trap and raft: catching anything, towing, barrier, wake, carrying. | `things.js`, `gifts.js`, `draw-made.js` | Each path plays differently from its other |
| 5. The rest | The other 20 items, in groups: building, keys, handy, food, looks. | as above | One group at a time |
| 6. Combining | Merging a friend's item into yours. | not designed | Needs a design first |

## The riskiest parts

- **Items need an identity.** The bag stacks things by name. A raft now carries its maker, laws, path and tier, so the bag, placing, storage, trading and saves all change. This is the largest piece of work, in stage 2.
- **Performance.** Every placed item with a ring checks what's near it on every step. Only items near a player should run, and stage 2 should measure it.
- **New movement rules** in stage 4 (towing, barriers, wakes) have never been tried. Trying towing in the test room first would be cheap.

## Decided for stage 1

1. **Trading (decided by Luke).** Drop the exchange. Keep the swap chest and town board for plain goods and items.

## To decide before stage 2

2. Do your hits still bend placed items for a while, on top of the built-in law?
3. Can friends use your placed items? Workshops are decided: anyone may craft at them, only the owner moves them.
4. Do bends affect items at all in this version? The plan assumes not.

## Left out

Region gifts (spring stone, hoist, vane, glowstone, young one) stay as they are.
