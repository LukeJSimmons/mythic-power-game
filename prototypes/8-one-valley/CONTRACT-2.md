# Contract, part two: crafting and polish

Read `CONTRACT.md` first. Its rules still hold: **touch only your own files**, commit nothing, switch no branch, almost no comments, unique top-level names, never name a law, bend or skill in another file's code. Friends' play is being built at the same time, so nothing may depend on there being one hero.

## Decided by Luke

- Crafting makes buildings, food, looks and conveniences. **Nothing crafted changes strength**: no more harm, no longer reach, no stronger law, no more health.
- Physics decides. A crafted thing is a body with weight, bounce, grip and the rest, so every power already does something to it. That is the whole charm: make a springboard huge, make a cart weightless, make a fence loud.
- Everyone can do everything. Falling loses only what you carry.
- Goods at home (`world.stores`) are shared. Plots, selling and townsfolk come later: leave them out.

Recipes, numbers and names are working defaults that Luke can strike out, so keep them all in one table.

## `crafts.js` (crafting session), loaded after `things.js`

- `const CRAFTS = { id: { name, group, cost, near, makes, text } }`. `group` is `"build" | "handy" | "food" | "looks"`. `cost` such as `{ wood: 6, stone: 2 }`. `near` is a made kind that must be close (`"bench"`, `"campfire"`) or left out. `makes` is one of `{ thing: kind }`, `{ food: id }`, `{ look: id, slot: "head" | "back" | "cloak" }`. `text` is one plain sentence in the first person, like the powers.
- It adds its kinds to `THINGS` itself, same shape as the others. Extras on a body must be numbers, strings or booleans, or they aren't saved. Each has `made: true`. `carries: true` means heroes on top don't wade (raft, plank bridge).
- `const CRAFTING`:
  - `check(world, hero, id)` -> `{ ok, why, lacks: { wood: 2 } }`, with `why` a short sentence.
  - `spot(world, hero, input)` -> `{ id, kind, x, y, angle, ok, why }` while holding something, else null. Core puts it in `hero.placing` every step.
  - `act(world, hero, action)` -> `{ ok, why }`, **the only way anything is changed**, and it trusts nothing in `action`, since friends' browsers send these: `{ do: "make", id }`, `{ do: "hold", id }` (id null puts it away), `{ do: "place", x, y, angle }`, `{ do: "eat", id }`, `{ do: "wear", id }`, `{ do: "take" }` (nearest made thing back into the kit).
  - `step(world, dt)` called once a step by core.
- On the hero, saved by core: `kit` (`{ fence: 3 }`, made things and food not yet used), `holding` (id or null), `looks` (`{ owned: { strawHat: true }, head: "strawHat" }`). Falling does not lose the kit.
- Costs come from the hero's pack first, then from `world.stores` when home.
- Marks: `{ type: "word" }` for refusals and results, plus `{ type: "made", x, y, r, life }` when something is made or placed.

## `craft-panel.js`, `craft-panel.css` (panel session)

`const CRAFTPANEL = { mount(element, world, act), refresh() }`. `act(action)` returns `{ ok, why }`, or nothing when a server will answer later. Recipes by group with costs, what's missing, and Make; the kit with Place and Eat; looks with Wear. Core opens it with C, or a "Make" button.

## Drawing (drawing session): own files only

Every made kind, `hero.placing` as a see-through outline (clear when `ok`, plainly blocked when not), looks worn by heroes, and the `made` mark. Bodies have `angle` when it matters. Unknown kinds must fall back to a plain shape, never break.

## `guide.js`, `guide.css` (guide session)

`const GUIDE = { mount(element, world), refresh(input) }`: first steps, a small map, and a journal of firsts. Core removes its own tips once this exists, and calls `refresh` ten times a second.

## Core (main session)

`valley.js`, `world.js`, `page.js`, `page.css`, `index.html`, `load.js`, `bundle.js`.
